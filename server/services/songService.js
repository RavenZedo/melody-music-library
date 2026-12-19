import { AppError } from '../middleware/AppError.js'
import Song from '../models/Song.js'
import { isValidObjectId } from '../validators/common.js'

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export const SONG_PUBLIC_SELECT =
  'provider externalId title artist album genre coverImage audioUrl duration playable licenseUrl shareUrl releaseDate createdAt'

export async function resolveOrUpsertSong({ songId, track }, { requirePlayable = true } = {}) {
  if (songId) {
    if (!isValidObjectId(songId)) {
      throw new AppError('Invalid song ID format', 400)
    }
    const existing = await Song.findById(songId)
    if (!existing) {
      throw new AppError('Song not found', 404)
    }
    if (requirePlayable && (existing.playable === false || !existing.audioUrl)) {
      throw new AppError('Playback is unavailable for this metadata-only track', 400)
    }
    return existing
  }

  if (!track || typeof track !== 'object') {
    throw new AppError('Valid songId or track payload is required', 400)
  }

  const provider = String(track.provider || '').trim().toLowerCase()
  const externalId = String(track.externalId || '').trim()

  if (!['jamendo', 'local'].includes(provider) || !externalId) {
    if (provider === 'musicbrainz' || track.playable === false) {
      throw new AppError(
        'This track is metadata-only and cannot be played or saved as a streamable track.',
        400,
      )
    }
    throw new AppError('External track must specify a supported provider and externalId', 400)
  }

  const audioUrl = typeof track.audioUrl === 'string' ? track.audioUrl.trim() : ''
  const isPlayable = track.playable !== false && Boolean(audioUrl)

  if (requirePlayable && !isPlayable) {
    throw new AppError('This track does not have a valid playable audio URL', 400)
  }

  const updateFields = {
    provider,
    externalId,
    title: String(track.title || 'Untitled Track').trim().slice(0, 160),
    artist: String(track.artist || 'Unknown Artist').trim().slice(0, 120),
    album: String(track.album || 'Singles').trim().slice(0, 160),
    genre: String(track.genre || 'Independent').trim().slice(0, 60),
    coverImage: typeof track.coverImage === 'string' && track.coverImage.trim() ? track.coverImage.trim() : null,
    audioUrl: audioUrl || null,
    duration: Math.max(0, Math.round(Number(track.duration) || 0)),
    playable: isPlayable,
    licenseUrl: typeof track.licenseUrl === 'string' && track.licenseUrl.trim() ? track.licenseUrl.trim() : null,
    shareUrl: typeof track.shareUrl === 'string' && track.shareUrl.trim() ? track.shareUrl.trim() : null,
    releaseDate: typeof track.releaseDate === 'string' && track.releaseDate.trim() ? track.releaseDate.trim() : null,
  }

  return Song.findOneAndUpdate(
    { provider, externalId },
    { $set: updateFields },
    { new: true, upsert: true, runValidators: true },
  )
}

export async function listSongs({ page = 1, limit = 24, genre, search, q } = {}) {
  const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1)
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 24, 1), 100)
  const skip = (parsedPage - 1) * parsedLimit

  const filter = {}

  if (genre && genre.trim() && genre.trim().toLowerCase() !== 'all') {
    filter.genre = new RegExp(`^${escapeRegex(genre.trim())}$`, 'i')
  }

  const searchTerm = (search ?? q ?? '').trim()
  if (searchTerm) {
    const regex = new RegExp(escapeRegex(searchTerm), 'i')
    filter.$or = [
      { title: regex },
      { artist: regex },
      { album: regex },
      { genre: regex },
    ]
  }

  const [songs, total, rawGenres] = await Promise.all([
    Song.find(filter)
      .sort({ createdAt: -1, title: 1 })
      .skip(skip)
      .limit(parsedLimit),
    Song.countDocuments(filter),
    Song.distinct('genre'),
  ])

  const totalPages = Math.max(Math.ceil(total / parsedLimit), 1)
  const genres = rawGenres.filter(Boolean).sort((a, b) => a.localeCompare(b))

  return {
    songs,
    genres,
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

export async function getGenres() {
  const genreAggregation = await Song.aggregate([
    {
      $group: {
        _id: '$genre',
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ])

  return genreAggregation.map((item) => ({
    name: item._id,
    count: item.count,
  }))
}

export async function getSongById(songId) {
  const song = await Song.findById(songId)
  if (!song) {
    throw new AppError('Song not found', 404)
  }
  return song
}
