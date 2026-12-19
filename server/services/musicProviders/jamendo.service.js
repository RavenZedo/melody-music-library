import { getEnv } from '../../config/env.js'
import { AppError } from '../../middleware/AppError.js'
import { TtlCache } from './cache.js'

export const JAMENDO_GENRES = [
  'Electronic',
  'Pop',
  'Rock',
  'Ambient',
  'Jazz',
  'Lo-Fi',
  'Hip-Hop',
  'Classical',
  'Acoustic',
  'Indie',
  'Chillout',
  'Synthwave',
]

const jamendoCache = new TtlCache({ ttlMs: 120_000, maxEntries: 150 })

function isValidHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim())
}

function formatGenreLabel(rawTag) {
  if (!rawTag || typeof rawTag !== 'string') return 'Independent'
  const clean = rawTag.trim().toLowerCase()
  if (!clean) return 'Independent'
  if (clean === 'lofi' || clean === 'lo-fi') return 'Lo-Fi'
  if (clean === 'hiphop' || clean === 'hip-hop') return 'Hip-Hop'
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

function mapGenreToTag(genre) {
  if (!genre || genre.trim().toLowerCase() === 'all') return ''
  const normalized = genre.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  if (normalized === 'jazzfusion') return 'jazz'
  return normalized
}

export function isJamendoConfigured() {
  return Boolean(getEnv().jamendoClientId)
}

export function clearJamendoCache() {
  jamendoCache.clear()
}

export function normalizeJamendoTrack(raw) {
  const genres = Array.isArray(raw?.musicinfo?.tags?.genres)
    ? raw.musicinfo.tags.genres
    : []
  const varTags = Array.isArray(raw?.musicinfo?.tags?.vartags)
    ? raw.musicinfo.tags.vartags
    : []
  const primaryGenre = formatGenreLabel(genres[0] || varTags[0])

  const audioUrl = isValidHttpUrl(raw?.audio) ? raw.audio.trim() : null
  const coverRaw = raw?.album_image || raw?.image || ''
  const coverImage = isValidHttpUrl(coverRaw) ? coverRaw.trim() : null
  const durationSeconds = Number(raw?.duration)

  return {
    _id: null,
    id: `jamendo:${raw.id}`,
    provider: 'jamendo',
    providerName: 'Jamendo',
    externalId: String(raw.id),
    title: (raw?.name || 'Untitled Track').trim(),
    artist: (raw?.artist_name || 'Unknown Artist').trim(),
    album: (raw?.album_name || 'Single').trim(),
    genre: primaryGenre,
    tags: [...new Set([...genres, ...varTags])].slice(0, 6),
    coverImage,
    audioUrl,
    duration: Number.isFinite(durationSeconds) && durationSeconds > 0 ? Math.round(durationSeconds) : 0,
    playable: Boolean(audioUrl),
    playbackStatus: audioUrl ? 'playable' : 'unavailable',
    unavailableReason: audioUrl
      ? null
      : 'Jamendo did not return a playable audio stream for this track.',
    licenseUrl: isValidHttpUrl(raw?.license_ccurl) ? raw.license_ccurl.trim() : null,
    shareUrl: isValidHttpUrl(raw?.shareurl) ? raw.shareurl.trim() : null,
    releaseDate: raw?.releasedate || null,
  }
}

async function requestJamendo(endpointPath, params = {}, fetchImpl = fetch) {
  const { jamendoClientId, jamendoApiBaseUrl } = getEnv()

  if (!jamendoClientId) {
    throw new AppError(
      'Jamendo Client ID is not configured on the server. Set JAMENDO_CLIENT_ID in server/.env.',
      503,
    )
  }

  const searchParams = new URLSearchParams({
    client_id: jamendoClientId,
    format: 'json',
  })

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim())
    }
  }

  const url = `${jamendoApiBaseUrl}${endpointPath}?${searchParams.toString()}`
  const cacheKey = url.replace(jamendoClientId, '***')
  const cached = jamendoCache.get(cacheKey)
  if (cached) {
    return cached
  }

  let response
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new AppError('Jamendo API request timed out. Please try again.', 504)
    }
    throw new AppError('Unable to reach Jamendo music catalog service.', 502)
  }

  if (response.status === 429) {
    throw new AppError('Jamendo API rate limit exceeded. Please wait briefly and try again.', 429)
  }

  if (!response.ok) {
    throw new AppError(`Jamendo API error (${response.status})`, 502)
  }

  const data = await response.json()
  const headerCode = Number(data?.headers?.code ?? 0)
  if (data?.headers?.status === 'failed' || headerCode !== 0) {
    if (headerCode === 22) {
      throw new AppError('Jamendo API rate limit reached. Please retry shortly.', 429)
    }
    if (headerCode === 5) {
      throw new AppError('Configured Jamendo Client ID is invalid.', 502)
    }
    throw new AppError(data?.headers?.error_message || 'Jamendo returned an error response.', 502)
  }

  jamendoCache.set(cacheKey, data)
  return data
}

export async function searchJamendoTracks(
  { q = '', title = '', artist = '', album = '', genre = '', page = 1, limit = 20 } = {},
  fetchImpl = fetch,
) {
  const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1)
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 50)
  const offset = (parsedPage - 1) * parsedLimit
  const tag = mapGenreToTag(genre)

  const hasQuery = Boolean(q || title || artist || album || tag)

  const data = await requestJamendo(
    '/tracks/',
    {
      ...(q ? { search: q } : {}),
      ...(title ? { namesearch: title } : {}),
      ...(artist ? { artist_name: artist } : {}),
      ...(album ? { album_name: album } : {}),
      ...(tag ? { fuzzytags: tag } : {}),
      ...(hasQuery ? {} : { order: 'popularity_total' }),
      include: 'musicinfo+licenses',
      audioformat: 'mp32',
      imagesize: 400,
      fullcount: 'true',
      offset,
      limit: parsedLimit,
    },
    fetchImpl,
  )

  const tracks = (data?.results || []).map(normalizeJamendoTrack)
  const rawTotal = Number(data?.headers?.results_fullcount)
  const total = Number.isFinite(rawTotal) ? rawTotal : offset + tracks.length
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

export async function getJamendoTrackById(externalId, fetchImpl = fetch) {
  const cleanId = String(externalId || '').trim()
  if (!/^\d+$/.test(cleanId)) {
    throw new AppError('Invalid Jamendo track identifier', 400)
  }

  const data = await requestJamendo(
    '/tracks/',
    {
      id: cleanId,
      include: 'musicinfo+licenses',
      audioformat: 'mp32',
      imagesize: 400,
    },
    fetchImpl,
  )

  const raw = data?.results?.[0]
  if (!raw) {
    throw new AppError('Track not found on Jamendo', 404)
  }

  return normalizeJamendoTrack(raw)
}

export async function getJamendoTrending(
  { genre = '', page = 1, limit = 16 } = {},
  fetchImpl = fetch,
) {
  const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1)
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 16, 1), 50)
  const offset = (parsedPage - 1) * parsedLimit
  const tag = mapGenreToTag(genre)

  const data = await requestJamendo(
    '/tracks/',
    {
      order: 'popularity_total',
      ...(tag ? { fuzzytags: tag } : { featured: 1 }),
      include: 'musicinfo+licenses',
      audioformat: 'mp32',
      imagesize: 400,
      fullcount: 'true',
      offset,
      limit: parsedLimit,
    },
    fetchImpl,
  )

  const tracks = (data?.results || []).map(normalizeJamendoTrack)
  const rawTotal = Number(data?.headers?.results_fullcount)
  const total = Number.isFinite(rawTotal) ? rawTotal : offset + tracks.length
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

export async function getJamendoRecommendations(
  { genre = '', limit = 12 } = {},
  fetchImpl = fetch,
) {
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 12, 1), 40)
  const tag = mapGenreToTag(genre)

  const data = await requestJamendo(
    '/tracks/',
    {
      order: 'popularity_week',
      ...(tag ? { fuzzytags: tag } : {}),
      include: 'musicinfo+licenses',
      audioformat: 'mp32',
      imagesize: 400,
      limit: parsedLimit,
    },
    fetchImpl,
  )

  return (data?.results || []).map(normalizeJamendoTrack)
}
