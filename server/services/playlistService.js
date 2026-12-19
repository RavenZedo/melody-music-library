import { AppError } from '../middleware/AppError.js'
import Playlist from '../models/Playlist.js'
import { SONG_PUBLIC_SELECT, resolveOrUpsertSong } from './songService.js'

const POPULATE_SONGS_OPTIONS = {
  path: 'songs',
  select: SONG_PUBLIC_SELECT,
}

async function findOwnedPlaylist(playlistId, userId) {
  const playlist = await Playlist.findById(playlistId)
  if (!playlist) {
    throw new AppError('Playlist not found', 404)
  }

  if (String(playlist.owner) !== String(userId)) {
    throw new AppError('You do not have permission to access this playlist', 403)
  }

  return playlist
}

export async function createPlaylist(userId, { name, description = '' }) {
  const playlist = await Playlist.create({
    name: name.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    owner: userId,
    songs: [],
  })

  return playlist.populate(POPULATE_SONGS_OPTIONS)
}

export async function getUserPlaylists(userId) {
  return Playlist.find({ owner: userId })
    .sort({ updatedAt: -1 })
    .populate(POPULATE_SONGS_OPTIONS)
}

export async function getPlaylistById(playlistId, userId) {
  const playlist = await findOwnedPlaylist(playlistId, userId)
  await playlist.populate([
    POPULATE_SONGS_OPTIONS,
    { path: 'owner', select: 'name email' },
  ])
  return playlist
}

export async function updatePlaylist(playlistId, userId, { name, description }) {
  const playlist = await findOwnedPlaylist(playlistId, userId)

  if (name !== undefined) {
    playlist.name = name.trim()
  }
  if (description !== undefined) {
    playlist.description = description.trim()
  }

  await playlist.save()
  await playlist.populate(POPULATE_SONGS_OPTIONS)
  return playlist
}

export async function deletePlaylist(playlistId, userId) {
  const playlist = await findOwnedPlaylist(playlistId, userId)
  await playlist.deleteOne()
  return { id: String(playlist._id) }
}

export async function addSongToPlaylist(playlistId, userId, songPayload) {
  const playlist = await findOwnedPlaylist(playlistId, userId)
  const song = await resolveOrUpsertSong(songPayload, { requirePlayable: true })

  const alreadyExists = playlist.songs.some((id) => String(id) === String(song._id))
  if (alreadyExists) {
    throw new AppError('Song is already in this playlist', 409)
  }

  playlist.songs.push(song._id)
  await playlist.save()
  await playlist.populate(POPULATE_SONGS_OPTIONS)
  return playlist
}

export async function removeSongFromPlaylist(playlistId, userId, songId) {
  const playlist = await findOwnedPlaylist(playlistId, userId)

  const initialCount = playlist.songs.length
  playlist.songs = playlist.songs.filter((id) => String(id) !== String(songId))

  if (playlist.songs.length === initialCount) {
    throw new AppError('Song is not in this playlist', 404)
  }

  await playlist.save()
  await playlist.populate(POPULATE_SONGS_OPTIONS)
  return playlist
}
