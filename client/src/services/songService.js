import api from './api'

export async function fetchSongs(params = {}) {
  const { data } = await api.get('/songs', { params })
  return data.data
}

export async function searchSongs(params = {}) {
  const { data } = await api.get('/songs/search', { params })
  return data.data
}

export async function fetchSongGenres() {
  const { data } = await api.get('/songs/genres')
  return data.data.genres
}

export async function fetchSongById(id) {
  const { data } = await api.get(`/songs/${id}`)
  return data.data.song
}
