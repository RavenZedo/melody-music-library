import api from './api'

export async function searchMusicCatalog(params = {}) {
  const { data } = await api.get('/music/search', { params })
  return data.data
}

export async function fetchMusicTrack(id) {
  const { data } = await api.get(`/music/track/${encodeURIComponent(id)}`)
  return data.data.track
}

export async function fetchMusicGenres() {
  const { data } = await api.get('/music/genres')
  return data.data.genres
}

export async function fetchTrendingMusic(params = {}) {
  const { data } = await api.get('/music/trending', { params })
  return data.data
}

export async function fetchMusicRecommendations(params = {}) {
  const { data } = await api.get('/music/recommendations', { params })
  return data.data
}
