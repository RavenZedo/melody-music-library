import { getEnv } from '../../config/env.js'
import { AppError } from '../../middleware/AppError.js'
import { TtlCache } from './cache.js'

const mbCache = new TtlCache({ ttlMs: 300_000, maxEntries: 150 })
let lastRequestTimestamp = 0
let throttleChain = Promise.resolve()

function enqueueRateLimited(fn) {
  const task = throttleChain.then(async () => {
    const elapsed = Date.now() - lastRequestTimestamp
    if (elapsed < 1100) {
      await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed))
    }
    lastRequestTimestamp = Date.now()
    return fn()
  })
  throttleChain = task.catch(() => {})
  return task
}

function escapeLucene(value) {
  return String(value).replace(/([+\-!(){}[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1').trim()
}

function formatArtistCredit(artistCredits) {
  if (!Array.isArray(artistCredits) || artistCredits.length === 0) {
    return 'Unknown Artist'
  }
  return artistCredits
    .map((credit) => `${credit?.name || credit?.artist?.name || ''}${credit?.joinphrase || ''}`)
    .join('')
    .trim() || 'Unknown Artist'
}

export function clearMusicBrainzCache() {
  mbCache.clear()
}

export function normalizeMusicBrainzRecording(raw) {
  const releases = Array.isArray(raw?.releases) ? raw.releases : []
  const primaryRelease = releases[0] || null
  const tags = Array.isArray(raw?.tags)
    ? [...raw.tags].sort((a, b) => (b.count || 0) - (a.count || 0))
    : []

  const topTag = tags[0]?.name
  const genre = topTag
    ? topTag.charAt(0).toUpperCase() + topTag.slice(1)
    : 'Metadata Catalog'

  const hasCoverArt =
    Boolean(primaryRelease?.id) &&
    (primaryRelease?.['cover-art-archive']?.front === true ||
      primaryRelease?.['cover-art-archive']?.artwork === true)

  const coverImage = hasCoverArt
    ? `https://coverartarchive.org/release/${primaryRelease.id}/front-250`
    : null

  const lengthMs = Number(raw?.length)
  const duration =
    Number.isFinite(lengthMs) && lengthMs > 0 ? Math.round(lengthMs / 1000) : null

  return {
    _id: null,
    id: `musicbrainz:${raw.id}`,
    provider: 'musicbrainz',
    providerName: 'MusicBrainz',
    externalId: String(raw.id),
    title: (raw?.title || 'Untitled Recording').trim(),
    artist: formatArtistCredit(raw?.['artist-credit']),
    album: (primaryRelease?.title || 'Unlinked Release').trim(),
    genre,
    tags: tags.slice(0, 5).map((t) => t.name),
    coverImage,
    audioUrl: null,
    duration,
    playable: false,
    playbackStatus: 'metadata_only',
    unavailableReason:
      'MusicBrainz is a metadata encyclopedia only. Legal audio streaming is unavailable for this recording.',
    licenseUrl: null,
    shareUrl: `https://musicbrainz.org/recording/${raw.id}`,
    releaseDate: primaryRelease?.date || raw?.['first-release-date'] || null,
  }
}

async function requestMusicBrainz(pathWithQuery, fetchImpl = fetch, skipThrottle = false) {
  const { musicBrainzApiBaseUrl, musicBrainzUserAgent } = getEnv()
  const url = `${musicBrainzApiBaseUrl}${pathWithQuery}`

  const cached = mbCache.get(url)
  if (cached) {
    return cached
  }

  const execute = async (attempt = 0) => {
    let response
    try {
      response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': musicBrainzUserAgent,
        },
        signal: AbortSignal.timeout(8000),
      })
    } catch (err) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        throw new AppError('MusicBrainz API request timed out.', 504)
      }
      throw new AppError('Unable to reach MusicBrainz metadata service.', 502)
    }

    if ((response.status === 503 || response.status === 429) && attempt < 2 && !skipThrottle) {
      const waitMs = attempt === 0 ? 1200 : 2400
      await new Promise((resolve) => setTimeout(resolve, waitMs))
      return execute(attempt + 1)
    }

    if (response.status === 503 || response.status === 429) {
      throw new AppError('MusicBrainz API rate limit reached. Please retry shortly.', 429)
    }

    if (response.status === 404) {
      throw new AppError('Recording not found in MusicBrainz', 404)
    }

    if (!response.ok) {
      throw new AppError(`MusicBrainz API error (${response.status})`, 502)
    }

    const data = await response.json()
    mbCache.set(url, data)
    return data
  }

  return skipThrottle || fetchImpl !== fetch ? execute(0) : enqueueRateLimited(() => execute(0))
}

export function buildMusicBrainzLuceneQuery({ q = '', title = '', artist = '', album = '', genre = '' }) {
  const clauses = []

  if (title) {
    clauses.push(`recording:"${escapeLucene(title)}"`)
  }
  if (artist) {
    clauses.push(`artist:"${escapeLucene(artist)}"`)
  }
  if (album) {
    clauses.push(`release:"${escapeLucene(album)}"`)
  }
  if (genre && genre.trim().toLowerCase() !== 'all') {
    clauses.push(`tag:"${escapeLucene(genre)}"`)
  }
  if (q) {
    const cleanQ = escapeLucene(q)
    const term = /\s/.test(cleanQ) ? `"${cleanQ}"` : cleanQ
    clauses.push(`(recording:${term} OR artist:${term} OR release:${term} OR tag:${term})`)
  }

  return clauses.join(' AND ')
}

export async function searchMusicBrainzRecordings(
  { q = '', title = '', artist = '', album = '', genre = '', page = 1, limit = 12 } = {},
  fetchImpl = fetch,
) {
  const luceneQuery = buildMusicBrainzLuceneQuery({ q, title, artist, album, genre })
  if (!luceneQuery) {
    return {
      tracks: [],
      pagination: { page: 1, limit: 12, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    }
  }

  const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1)
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 12, 1), 25)
  const offset = (parsedPage - 1) * parsedLimit

  const searchParams = new URLSearchParams({
    query: luceneQuery,
    fmt: 'json',
    limit: String(parsedLimit),
    offset: String(offset),
  })

  const data = await requestMusicBrainz(`/recording/?${searchParams.toString()}`, fetchImpl)
  const tracks = (data?.recordings || []).map(normalizeMusicBrainzRecording)
  const total = Number(data?.count) || tracks.length
  const totalPages = Math.max(Math.ceil(total / parsedLimit), 1)

  return {
    tracks,
    pagination: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages,
      hasNextPage: parsedPage < totalPages,
      hasPrevPage: parsedPage > 1,
    },
  }
}

export async function getMusicBrainzRecordingById(mbid, fetchImpl = fetch) {
  const cleanId = String(mbid || '').trim()
  if (!/^[0-9a-fA-F-]{36}$/.test(cleanId)) {
    throw new AppError('Invalid MusicBrainz recording ID', 400)
  }

  const data = await requestMusicBrainz(
    `/recording/${cleanId}?inc=artists+releases+tags&fmt=json`,
    fetchImpl,
  )

  return normalizeMusicBrainzRecording(data)
}
