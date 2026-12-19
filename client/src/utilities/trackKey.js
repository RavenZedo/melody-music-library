export function getTrackKey(track) {
  if (!track) return ''
  if (typeof track === 'string') return track
  if (track._id) return String(track._id)
  if (track.id) return String(track.id)
  if (track.provider && track.externalId) {
    return `${track.provider}:${track.externalId}`
  }
  return `${track.title || ''}-${track.artist || ''}`
}

export function getTrackKeys(track) {
  if (!track) return []
  if (typeof track === 'string') return [track]
  const keys = []
  if (track._id) keys.push(String(track._id))
  if (track.id) keys.push(String(track.id))
  if (track.provider && track.externalId) {
    keys.push(`${track.provider}:${track.externalId}`)
  }
  return [...new Set(keys)]
}

export function isTrackPlayable(track) {
  return Boolean(
    track &&
      track.playable !== false &&
      typeof track.audioUrl === 'string' &&
      track.audioUrl.trim().length > 0,
  )
}

export function buildExternalTrackPayload(track) {
  return {
    provider: track.provider || 'jamendo',
    externalId: String(track.externalId),
    title: track.title,
    artist: track.artist,
    album: track.album || 'Singles',
    genre: track.genre || 'Independent',
    coverImage: track.coverImage || null,
    audioUrl: track.audioUrl || null,
    duration: Number(track.duration) || 0,
    playable: isTrackPlayable(track),
    licenseUrl: track.licenseUrl || null,
    shareUrl: track.shareUrl || null,
    releaseDate: track.releaseDate || null,
  }
}
