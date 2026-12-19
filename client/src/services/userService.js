import { buildExternalTrackPayload } from '../utilities/trackKey'
import api from './api'

export async function fetchLikedSongs() {
  const { data } = await api.get('/users/liked-songs')
  return data.data
}

export async function likeSong(songOrId) {
  if (typeof songOrId === 'string') {
    const { data } = await api.post(`/users/liked-songs/${songOrId}`)
    return data.data
  }
  if (songOrId?._id) {
    const { data } = await api.post(`/users/liked-songs/${songOrId._id}`)
    return data.data
  }
  const { data } = await api.post('/users/liked-songs', {
    track: buildExternalTrackPayload(songOrId),
  })
  return data.data
}

export async function unlikeSong(songOrId) {
  if (typeof songOrId === 'string') {
    const { data } = await api.delete(`/users/liked-songs/${songOrId}`)
    return data.data
  }
  if (songOrId?._id) {
    const { data } = await api.delete(`/users/liked-songs/${songOrId._id}`)
    return data.data
  }
  const { data } = await api.delete(
    `/users/liked-songs/external/${encodeURIComponent(songOrId.provider)}/${encodeURIComponent(songOrId.externalId)}`,
  )
  return data.data
}

export async function fetchListeningHistory(limit = 20) {
  const { data } = await api.get('/users/history', { params: { limit } })
  return data.data.history
}

export async function recordPlayback(songOrId) {
  const payload =
    typeof songOrId === 'string'
      ? { songId: songOrId }
      : songOrId?._id
        ? { songId: songOrId._id }
        : { track: buildExternalTrackPayload(songOrId) }

  const { data } = await api.post('/users/history', payload)
  return data.data.entry
}

export async function fetchDashboardStats() {
  const { data } = await api.get('/users/dashboard')
  return data.data
}
