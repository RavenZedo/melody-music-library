import { AppError } from '../../middleware/AppError.js'
import Song from '../../models/Song.js'
import { isValidObjectId } from '../../validators/common.js'
import {
  JAMENDO_GENRES,
  getJamendoRecommendations,
  getJamendoTrackById,
  getJamendoTrending,
  isJamendoConfigured,
  searchJamendoTracks,
} from './jamendo.service.js'
import {
  getMusicBrainzRecordingById,
  searchMusicBrainzRecordings,
} from './musicbrainz.service.js'

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function normalizeLocalSong(songDoc) {
  const doc = typeof songDoc?.toObject === 'function' ? songDoc.toObject() : songDoc
  const provider = doc.provider || 'local'
  const playable = doc.playable !== false && Boolean(doc.audioUrl)

  return {
    _id: String(doc._id),
    id: doc.externalId && provider !== 'local' ? `${provider}:${doc.externalId}` : String(doc._id),
    provider,
    providerName: provider === 'jamendo' ? 'Jamendo' : 'Melody Local',
    externalId: doc.externalId || null,
    title: doc.title,
    artist: doc.artist,
    album: doc.album || 'Singles',
    genre: doc.genre || 'Independent',
    tags: doc.genre ? [doc.genre] : [],
    coverImage: doc.coverImage || null,
    audioUrl: doc.audioUrl || null,
    duration: Number(doc.duration) || 0,
    playable,
    playbackStatus: playable ? 'playable' : 'unavailable',
    unavailableReason: playable ? null : 'Playback audio URL is unavailable for this track.',
    licenseUrl: doc.licenseUrl || null,
    shareUrl: doc.shareUrl || null,
    releaseDate: doc.releaseDate || null,
    createdAt: doc.createdAt,
  }
}

async function searchLocalCatalog({ q = '', title = '', artist = '', album = '', genre = '', page = 1, limit = 20 }) {
  const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1)
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 50)
  const skip = (parsedPage - 1) * parsedLimit

  const andConditions = []

  if (genre && genre.trim() && genre.trim().toLowerCase() !== 'all') {
    andConditions.push({ genre: new RegExp(`^${escapeRegex(genre.trim())}$`, 'i') })
  }
  if (title) {
    andConditions.push({ title: new RegExp(escapeRegex(title), 'i') })
  }
  if (artist) {
    andConditions.push({ artist: new RegExp(escapeRegex(artist), 'i') })
  }
  if (album) {
    andConditions.push({ album: new RegExp(escapeRegex(album), 'i') })
  }
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i')
    andConditions.push({
      $or: [{ title: regex }, { artist: regex }, { album: regex }, { genre: regex }],
    })
  }

  const filter = andConditions.length > 0 ? { $and: andConditions } : {}

  const [docs, total] = await Promise.all([
    Song.find(filter).sort({ createdAt: -1, title: 1 }).skip(skip).limit(parsedLimit),
    Song.countDocuments(filter),
  ])

  const totalPages = Math.max(Math.ceil(total / parsedLimit), 1)
  return {
    tracks: docs.map(normalizeLocalSong),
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

function deduplicatePlayableTracks(tracks) {
  const seen = new Set()
  const unique = []
  for (const track of tracks) {
    const key =
      track.provider !== 'local' && track.externalId
        ? `${track.provider}:${track.externalId}`
        : track.id
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(track)
    }
  }
  return unique
}

export async function searchCatalog(queryOptions = {}, providers = {}) {
  const {
    q = '',
    title = '',
    artist = '',
    album = '',
    genre = '',
    source = 'all',
    page = 1,
    limit = 20,
  } = queryOptions

  const jamendoConfigured = providers.isJamendoConfigured
    ? providers.isJamendoConfigured()
    : isJamendoConfigured()
  const searchJamendo = providers.searchJamendoTracks || searchJamendoTracks
  const searchMb = providers.searchMusicBrainzRecordings || searchMusicBrainzRecordings

  const providerStatus = {
    local: { available: true, status: 'ready' },
    jamendo: {
      configured: jamendoConfigured,
      available: jamendoConfigured,
      status: jamendoConfigured ? 'ready' : 'unconfigured',
      message: jamendoConfigured
        ? null
        : 'JAMENDO_CLIENT_ID is not configured on the server. Add it to server/.env to search the full Jamendo catalog.',
    },
    musicbrainz: { available: true, status: 'ready', metadataOnly: true },
  }

  if (source === 'local') {
    const localResult = await searchLocalCatalog({ q, title, artist, album, genre, page, limit })
    return {
      tracks: localResult.tracks,
      metadataTracks: [],
      pagination: localResult.pagination,
      source: 'local',
      providers: providerStatus,
    }
  }

  if (source === 'jamendo') {
    if (!jamendoConfigured) {
      return {
        tracks: [],
        metadataTracks: [],
        pagination: { page: 1, limit: Number(limit) || 20, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        source: 'jamendo',
        providers: providerStatus,
      }
    }
    const jamendoResult = await searchJamendo({ q, title, artist, album, genre, page, limit })
    return {
      tracks: jamendoResult.tracks,
      metadataTracks: [],
      pagination: jamendoResult.pagination,
      source: 'jamendo',
      providers: providerStatus,
    }
  }

  if (source === 'musicbrainz') {
    const mbResult = await searchMb({ q, title, artist, album, genre, page, limit })
    return {
      tracks: mbResult.tracks,
      metadataTracks: mbResult.tracks,
      pagination: mbResult.pagination,
      source: 'musicbrainz',
      providers: providerStatus,
    }
  }

  // source === 'all': combine playable tracks from Local + Jamendo, and enrich commercial/missing queries with MusicBrainz metadata
  const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1)
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 50)
  const hasSearchCriteria = Boolean(q || title || artist || album || (genre && genre.toLowerCase() !== 'all'))

  const [localOutcome, jamendoOutcome] = await Promise.allSettled([
    parsedPage === 1 ? searchLocalCatalog({ q, title, artist, album, genre, page: 1, limit: 20 }) : Promise.resolve({ tracks: [], pagination: { total: 0 } }),
    jamendoConfigured
      ? searchJamendo({ q, title, artist, album, genre, page: parsedPage, limit: parsedLimit })
      : Promise.resolve(null),
  ])

  const localTracks = localOutcome.status === 'fulfilled' ? localOutcome.value.tracks : []
  let jamendoTracks = []
  let jamendoPagination = null

  if (jamendoOutcome.status === 'fulfilled' && jamendoOutcome.value) {
    jamendoTracks = jamendoOutcome.value.tracks
    jamendoPagination = jamendoOutcome.value.pagination
  } else if (jamendoOutcome.status === 'rejected') {
    providerStatus.jamendo.available = false
    providerStatus.jamendo.status = 'error'
    providerStatus.jamendo.message = jamendoOutcome.reason?.message || 'Jamendo search temporarily unavailable'
  }

  const combinedPlayable = deduplicatePlayableTracks([
    ...(parsedPage === 1 ? localTracks : []),
    ...jamendoTracks,
  ])

  let metadataTracks = []
  if (hasSearchCriteria && parsedPage === 1 && combinedPlayable.length < 6) {
    try {
      const mbResult = await searchMb({ q, title, artist, album, genre, page: 1, limit: 6 })
      metadataTracks = mbResult.tracks
    } catch (err) {
      providerStatus.musicbrainz.available = false
      providerStatus.musicbrainz.status = 'error'
      providerStatus.musicbrainz.message = err?.message || 'MusicBrainz lookup unavailable'
    }
  }

  const totalPlayable = jamendoPagination
    ? jamendoPagination.total + (parsedPage === 1 ? localTracks.filter((t) => t.provider === 'local').length : 0)
    : localTracks.length
  const totalPages = jamendoPagination
    ? jamendoPagination.totalPages
    : Math.max(Math.ceil(totalPlayable / parsedLimit), 1)

  return {
    tracks: combinedPlayable,
    metadataTracks,
    pagination: {
      page: parsedPage,
      limit: parsedLimit,
      total: totalPlayable,
      totalPages,
      hasNextPage: jamendoPagination ? jamendoPagination.hasNextPage : false,
      hasPrevPage: parsedPage > 1,
    },
    source: 'all',
    providers: providerStatus,
  }
}

export async function getTrackByCompositeId(rawId, providers = {}) {
  const id = String(rawId || '').trim()
  const fetchJamendoTrack = providers.getJamendoTrackById || getJamendoTrackById
  const fetchMbRecording = providers.getMusicBrainzRecordingById || getMusicBrainzRecordingById

  if (isValidObjectId(id)) {
    const song = await Song.findById(id)
    if (!song) throw new AppError('Track not found', 404)
    return normalizeLocalSong(song)
  }

  if (id.startsWith('local:')) {
    const mongoId = id.slice(6)
    if (!isValidObjectId(mongoId)) throw new AppError('Invalid local track ID', 400)
    const song = await Song.findById(mongoId)
    if (!song) throw new AppError('Track not found', 404)
    return normalizeLocalSong(song)
  }

  if (id.startsWith('jamendo:')) {
    const externalId = id.slice(8)
    const saved = await Song.findOne({ provider: 'jamendo', externalId })
    if (saved) return normalizeLocalSong(saved)
    return fetchJamendoTrack(externalId)
  }

  if (id.startsWith('musicbrainz:')) {
    return fetchMbRecording(id.slice(12))
  }

  throw new AppError('Unsupported track identifier format', 400)
}

export async function getTrending({ genre = '', page = 1, limit = 16 } = {}, providers = {}) {
  const jamendoConfigured = providers.isJamendoConfigured
    ? providers.isJamendoConfigured()
    : isJamendoConfigured()
  const fetchTrending = providers.getJamendoTrending || getJamendoTrending

  if (jamendoConfigured) {
    try {
      const result = await fetchTrending({ genre, page, limit })
      return {
        tracks: result.tracks,
        pagination: result.pagination,
        provider: 'jamendo',
        notice: null,
      }
    } catch (err) {
      const fallback = await searchLocalCatalog({ genre, page, limit })
      return {
        tracks: fallback.tracks,
        pagination: fallback.pagination,
        provider: 'local',
        notice: err?.message || 'Jamendo trending is temporarily unavailable; showing local catalog.',
      }
    }
  }

  const localResult = await searchLocalCatalog({ genre, page, limit })
  return {
    tracks: localResult.tracks,
    pagination: localResult.pagination,
    provider: 'local',
    notice: 'Add JAMENDO_CLIENT_ID in server/.env to view global trending tracks from Jamendo.',
  }
}

export async function getRecommendations({ genre = '', limit = 12 } = {}, providers = {}) {
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 12, 1), 40)
  const jamendoConfigured = providers.isJamendoConfigured
    ? providers.isJamendoConfigured()
    : isJamendoConfigured()
  const fetchRecs = providers.getJamendoRecommendations || getJamendoRecommendations

  let jamendoTracks = []
  let notice = null

  if (jamendoConfigured) {
    try {
      jamendoTracks = await fetchRecs({ genre, limit: parsedLimit })
    } catch (err) {
      notice = err?.message || 'Jamendo recommendations temporarily unavailable.'
    }
  } else {
    notice = 'Add JAMENDO_CLIENT_ID in server/.env to enable external Jamendo recommendations.'
  }

  let localDocs = []
  try {
    localDocs = await Song.find(
      genre && genre.toLowerCase() !== 'all'
        ? { genre: new RegExp(`^${escapeRegex(genre.trim())}$`, 'i') }
        : {},
    )
      .sort({ createdAt: -1 })
      .limit(parsedLimit)
  } catch (err) {
    if (!notice) {
      notice = err?.message || 'Local catalog recommendations temporarily unavailable.'
    }
  }

  const combined = deduplicatePlayableTracks([
    ...jamendoTracks,
    ...localDocs.map(normalizeLocalSong),
  ]).slice(0, parsedLimit)

  return {
    tracks: combined,
    provider: jamendoTracks.length > 0 ? 'jamendo+local' : 'local',
    notice,
  }
}

export async function getCombinedGenres() {
  let localGenres = []
  try {
    localGenres = await Song.distinct('genre')
  } catch {
    localGenres = []
  }
  const merged = new Set([...JAMENDO_GENRES, ...localGenres.filter(Boolean)])
  return [...merged].sort((a, b) => a.localeCompare(b))
}
