import { AppError } from '../middleware/AppError.js'
import ListeningHistory from '../models/ListeningHistory.js'
import Playlist from '../models/Playlist.js'
import Song from '../models/Song.js'
import User from '../models/User.js'
import { SONG_PUBLIC_SELECT, resolveOrUpsertSong } from './songService.js'

function buildLikedResponse(user) {
  const likedSongs = (user.likedSongs || []).filter(Boolean)
  const likedSongIds = likedSongs.map((song) => String(song._id))
  const likedTrackKeys = likedSongs.flatMap((song) => {
    const keys = [String(song._id)]
    if (song.provider && song.externalId) {
      keys.push(`${song.provider}:${song.externalId}`)
    }
    return keys
  })

  return {
    likedSongs,
    likedSongIds,
    likedTrackKeys,
  }
}

export async function getLikedSongs(userId) {
  const user = await User.findById(userId).populate({
    path: 'likedSongs',
    select: SONG_PUBLIC_SELECT,
  })

  if (!user) {
    throw new AppError('User not found', 404)
  }

  return buildLikedResponse(user)
}

export async function likeSong(userId, songPayload) {
  const song = await resolveOrUpsertSong(songPayload, { requirePlayable: true })

  const user = await User.findByIdAndUpdate(
    userId,
    { $addToSet: { likedSongs: song._id } },
    { new: true },
  ).populate({
    path: 'likedSongs',
    select: SONG_PUBLIC_SELECT,
  })

  if (!user) {
    throw new AppError('User not found', 404)
  }

  return buildLikedResponse(user)
}

export async function unlikeSong(userId, songId) {
  const song = await Song.findById(songId)
  if (!song) {
    throw new AppError('Song not found', 404)
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { likedSongs: song._id } },
    { new: true },
  ).populate({
    path: 'likedSongs',
    select: SONG_PUBLIC_SELECT,
  })

  if (!user) {
    throw new AppError('User not found', 404)
  }

  return buildLikedResponse(user)
}

export async function unlikeExternalSong(userId, provider, externalId) {
  const song = await Song.findOne({ provider, externalId: String(externalId) })
  if (!song) {
    throw new AppError('Song not found in liked library', 404)
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { likedSongs: song._id } },
    { new: true },
  ).populate({
    path: 'likedSongs',
    select: SONG_PUBLIC_SELECT,
  })

  if (!user) {
    throw new AppError('User not found', 404)
  }

  return buildLikedResponse(user)
}

export async function recordPlayback(userId, songPayload) {
  const song = await resolveOrUpsertSong(songPayload, { requirePlayable: true })

  const entry = await ListeningHistory.create({
    user: userId,
    song: song._id,
    playedAt: new Date(),
  })

  await entry.populate({
    path: 'song',
    select: SONG_PUBLIC_SELECT,
  })

  return entry
}

export async function getListeningHistory(userId, limit = 20) {
  const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 50)

  const entries = await ListeningHistory.find({ user: userId })
    .sort({ playedAt: -1 })
    .limit(parsedLimit)
    .populate({
      path: 'song',
      select: SONG_PUBLIC_SELECT,
    })

  return entries.filter((entry) => Boolean(entry.song))
}

export async function getDashboardStats(userId) {
  const [user, playlists, totalPlays, uniqueSongIds, recentHistory, totalLibrarySongs] =
    await Promise.all([
      User.findById(userId).populate({
        path: 'likedSongs',
        select: 'title artist genre duration provider externalId',
      }),
      Playlist.find({ owner: userId })
        .sort({ updatedAt: -1 })
        .populate({
          path: 'songs',
          select: 'title artist coverImage duration provider externalId playable',
        }),
      ListeningHistory.countDocuments({ user: userId }),
      ListeningHistory.distinct('song', { user: userId }),
      ListeningHistory.find({ user: userId })
        .sort({ playedAt: -1 })
        .limit(8)
        .populate({
          path: 'song',
          select: SONG_PUBLIC_SELECT,
        }),
      Song.countDocuments(),
    ])

  if (!user) {
    throw new AppError('User not found', 404)
  }

  const validRecentHistory = recentHistory.filter((entry) => Boolean(entry.song))
  const genreCounts = new Map()

  for (const entry of validRecentHistory) {
    const genre = entry.song?.genre
    if (genre) {
      genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1)
    }
  }

  for (const song of user.likedSongs || []) {
    if (song?.genre) {
      genreCounts.set(song.genre, (genreCounts.get(song.genre) || 0) + 1)
    }
  }

  const topGenres = [...genreCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([genre, score]) => ({ genre, score }))

  return {
    stats: {
      likedSongsCount: (user.likedSongs || []).filter(Boolean).length,
      playlistsCount: playlists.length,
      totalPlays,
      uniqueSongsPlayed: uniqueSongIds.length,
      totalLibrarySongs,
      topGenre: topGenres[0]?.genre || 'Discover',
    },
    topGenres,
    recentHistory: validRecentHistory,
    recentPlaylists: playlists.slice(0, 4),
  }
}
