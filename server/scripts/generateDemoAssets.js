import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEMO_TRACKS } from './demoTracks.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const AUDIO_DIR = path.resolve(__dirname, '../public/audio')
const COVERS_DIR = path.resolve(__dirname, '../public/covers')
const SAMPLE_RATE = 22050

function createWavBuffer(samples, sampleRate = SAMPLE_RATE) {
  const numChannels = 1
  const bitsPerSample = 16
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8
  const blockAlign = (numChannels * bitsPerSample) / 8
  const dataSize = samples.length * 2
  const buffer = Buffer.alloc(44 + dataSize)

  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + dataSize, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(numChannels, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(byteRate, 28)
  buffer.writeUInt16LE(blockAlign, 32)
  buffer.writeUInt16LE(bitsPerSample, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(dataSize, 40)

  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]))
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2)
  }

  return buffer
}

function softTriangle(phase) {
  return (2 / Math.PI) * Math.asin(Math.sin(phase))
}

function warmSaw(phase) {
  const normalized = (phase / (2 * Math.PI)) % 1
  const raw = 2 * normalized - 1
  return raw * 0.65 + Math.sin(phase) * 0.35
}

function synthesizeTrack(track) {
  const totalSamples = track.duration * SAMPLE_RATE
  const samples = new Float32Array(totalSamples)
  const { bpm, scale, chords, style } = track.synth

  const beatDuration = 60 / bpm
  const stepDuration = beatDuration / 2 // eighth-note grid
  const chordDuration = beatDuration * 4 // 1 bar per chord

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / SAMPLE_RATE
    const chordIndex = Math.floor(t / chordDuration) % chords.length
    const chord = chords[chordIndex]
    const chordLocalT = t % chordDuration

    const stepIndex = Math.floor(t / stepDuration)
    const stepLocalT = t % stepDuration
    const beatLocalT = t % beatDuration

    // Smooth global fade-in and fade-out
    const fadeIn = Math.min(1, t / 0.35)
    const fadeOut = Math.min(1, (track.duration - t) / 0.6)
    const masterEnv = fadeIn * fadeOut

    // 1. Chord pad / harmony layer
    let pad = 0
    const padAttack = Math.min(1, chordLocalT / 0.12)
    const padDecay =
      style === 'ambient'
        ? 0.85 + 0.15 * Math.sin(t * 1.1)
        : Math.exp(-chordLocalT * (style === 'acoustic' ? 1.1 : 0.45))

    for (let c = 0; c < chord.length; c += 1) {
      const freq = chord[c]
      const phase = 2 * Math.PI * freq * t
      if (style === 'synthwave' || style === 'electronic') {
        pad += softTriangle(phase) * 0.13
      } else if (style === 'acoustic') {
        pad += (Math.sin(phase) * 0.7 + Math.sin(phase * 2) * 0.25) * 0.11
      } else {
        pad += (Math.sin(phase) * 0.85 + Math.sin(phase * 2) * 0.15) * 0.12
      }
    }
    pad *= padAttack * padDecay

    // 2. Melodic / arpeggiated lead layer
    let lead = 0
    const notePatternIndex = (stepIndex * 3 + chordIndex) % scale.length
    const leadFreq = scale[notePatternIndex]
    const leadPhase = 2 * Math.PI * leadFreq * t
    const noteAttack = Math.min(1, stepLocalT / 0.025)
    const noteDecay = Math.exp(-stepLocalT * (style === 'ambient' ? 2.2 : 4.8))

    if (style === 'synthwave') {
      lead = warmSaw(leadPhase) * 0.14 * noteAttack * noteDecay
    } else if (style === 'acoustic') {
      lead =
        (Math.sin(leadPhase) * 0.7 + Math.sin(leadPhase * 2) * 0.22 + Math.sin(leadPhase * 3) * 0.08) *
        0.17 *
        noteAttack *
        noteDecay
    } else if (style === 'electronic') {
      lead = softTriangle(leadPhase * (stepIndex % 4 === 0 ? 2 : 1)) * 0.15 * noteAttack * noteDecay
    } else if (style === 'jazz') {
      const swingGate = stepIndex % 3 === 1 ? 0.45 : 1
      lead =
        (Math.sin(leadPhase) * 0.8 + Math.sin(leadPhase * 3) * 0.12) *
        0.16 *
        swingGate *
        noteAttack *
        noteDecay
    } else if (style === 'ambient') {
      const slowGate = stepIndex % 2 === 0 ? 1 : 0.25
      lead = Math.sin(leadPhase) * 0.14 * slowGate * noteAttack * noteDecay
    } else {
      // Lo-Fi mellow chime
      lead = (Math.sin(leadPhase) * 0.85 + Math.sin(leadPhase * 2) * 0.12) * 0.15 * noteAttack * noteDecay
    }

    // 3. Bass pulse & gentle kick on beats (skipped for ambient)
    let rhythm = 0
    if (style !== 'ambient') {
      const bassFreq = chord[0] * 0.5
      const bassEnv = Math.exp(-beatLocalT * 3.2)
      rhythm += Math.sin(2 * Math.PI * bassFreq * t) * 0.18 * bassEnv

      if (style === 'synthwave' || style === 'electronic') {
        const kickEnv = Math.exp(-beatLocalT * 24)
        const kickFreq = 52 + 85 * kickEnv
        rhythm += Math.sin(2 * Math.PI * kickFreq * beatLocalT) * 0.22 * kickEnv
      }
    }

    samples[i] = Math.tanh((pad + lead + rhythm) * 1.15) * 0.78 * masterEnv
  }

  return createWavBuffer(samples)
}

function buildCoverSvg(track) {
  const [bg, primary, highlight] = track.palette
  let motifSvg = ''

  if (track.motif === 'rings') {
    motifSvg = `
      <circle cx="256" cy="230" r="140" fill="none" stroke="${primary}" stroke-opacity="0.25" stroke-width="2" />
      <circle cx="256" cy="230" r="102" fill="none" stroke="${primary}" stroke-opacity="0.45" stroke-width="4" />
      <circle cx="256" cy="230" r="64" fill="none" stroke="${highlight}" stroke-opacity="0.8" stroke-width="6" />
      <circle cx="256" cy="230" r="22" fill="${primary}" />
    `
  } else if (track.motif === 'horizon') {
    motifSvg = `
      <circle cx="256" cy="200" r="92" fill="url(#accentGrad)" opacity="0.85" />
      <rect x="64" y="218" width="384" height="8" rx="4" fill="${bg}" />
      <rect x="64" y="238" width="384" height="10" rx="5" fill="${bg}" />
      <rect x="64" y="262" width="384" height="12" rx="6" fill="${bg}" />
      <line x1="72" y1="312" x2="440" y2="312" stroke="${highlight}" stroke-opacity="0.4" stroke-width="2" />
    `
  } else if (track.motif === 'waves') {
    motifSvg = `
      <path d="M56 230 Q156 150 256 230 T456 230" fill="none" stroke="${highlight}" stroke-width="6" stroke-linecap="round" opacity="0.85" />
      <path d="M56 265 Q156 185 256 265 T456 265" fill="none" stroke="${primary}" stroke-width="5" stroke-linecap="round" opacity="0.65" />
      <path d="M56 300 Q156 220 256 300 T456 300" fill="none" stroke="${primary}" stroke-width="3" stroke-linecap="round" opacity="0.35" />
    `
  } else if (track.motif === 'grid') {
    const bars = [56, 118, 172, 134, 188, 92, 146, 78]
    motifSvg = bars
      .map((height, idx) => {
        const x = 96 + idx * 42
        const y = 310 - height
        return `<rect x="${x}" y="${y}" width="24" height="${height}" rx="12" fill="${idx % 2 === 0 ? primary : highlight}" opacity="${0.55 + (idx % 3) * 0.15}" />`
      })
      .join('\n')
  } else {
    motifSvg = `
      <ellipse cx="256" cy="230" rx="145" ry="62" transform="rotate(-24 256 230)" fill="none" stroke="${primary}" stroke-width="4" opacity="0.7" />
      <ellipse cx="256" cy="230" rx="145" ry="62" transform="rotate(24 256 230)" fill="none" stroke="${highlight}" stroke-width="3" opacity="0.5" />
      <circle cx="256" cy="230" r="34" fill="url(#accentGrad)" />
    `
  }

  const cleanTitle = track.title.replace(' (Demo)', '').replace(/&/g, '&amp;')
  const cleanGenre = track.genre.toUpperCase().replace(/&/g, '&amp;')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg}" />
      <stop offset="100%" stop-color="#09090b" />
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${highlight}" />
      <stop offset="100%" stop-color="${primary}" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="36" fill="url(#bgGrad)" />
  <rect x="16" y="16" width="480" height="480" rx="28" fill="none" stroke="${primary}" stroke-opacity="0.22" stroke-width="2" />
  ${motifSvg}
  <text x="44" y="408" fill="${highlight}" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="3">${cleanGenre}</text>
  <text x="44" y="448" fill="#f4f4f5" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700">${cleanTitle}</text>
</svg>
`
}

export async function generateDemoAssets() {
  await fs.mkdir(AUDIO_DIR, { recursive: true })
  await fs.mkdir(COVERS_DIR, { recursive: true })

  for (const track of DEMO_TRACKS) {
    const wavBuffer = synthesizeTrack(track)
    const svgContent = buildCoverSvg(track)

    await Promise.all([
      fs.writeFile(path.join(AUDIO_DIR, `${track.slug}.wav`), wavBuffer),
      fs.writeFile(path.join(COVERS_DIR, `${track.slug}.svg`), svgContent, 'utf8'),
    ])
  }

  return DEMO_TRACKS.length
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === __filename

if (isDirectExecution) {
  generateDemoAssets()
    .then((count) => {
      console.log(`[Melody Assets] Generated ${count} demo WAV tracks and SVG covers.`)
    })
    .catch((err) => {
      console.error('[Melody Assets] Failed to generate assets:', err)
      process.exit(1)
    })
}
