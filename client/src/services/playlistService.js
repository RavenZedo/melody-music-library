import { buildExternalTrackPayload } from '../utilities/trackKey'
import api from './api'

export async function fetchPlaylists() {
  const { data } = await api.get('/playlists')
  return data.data.playlists
}

export async function fetchPlaylistById(id) {
  const { data } = await api.get(`/playlists/${id}`)
  return data.data.playlist
}

export async function createPlaylist(payload) {
  const { data } = await api.post('/playlists', payload)
  return data.data.playlist
}

export async function updatePlaylist(id, payload) {
  const { data } = await api.put(`/playlists/${id}`, payload)
  return data.data.playlist
}

export async function deletePlaylist(id) {
  const { data } = await api.delete(`/playlists/${id}`)
  return data.data
}

export async function addSongToPlaylist(playlistId, songOrId) {
  const payload =
    typeof songOrId === 'string'
      ? { songId: songOrId }
      : songOrId?._id
        ? { songId: songOrId._id }
        : { track: buildExternalTrackPayload(songOrId) }

  const { data } = await api.post(`/playlists/${playlistId}/songs`, payload)
  return data.data.playlist
}

export async function removeSongFromPlaylist(playlistId, songId) {
  const { data } = await api.delete(`/playlists/${playlistId}/songs/${songId}`)
  return data.data.playlist
}
