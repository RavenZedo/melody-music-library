import { isNonEmptyString, isValidObjectId } from './common.js'

export function validateUserSongIdParam(req) {
  const errors = []
  if (!isValidObjectId(req.params?.songId)) {
    errors.push('Invalid song ID format')
  }
  return errors
}

export function validateExternalTrackParams(req) {
  const errors = []
  const { provider, externalId } = req.params || {}
  if (!['jamendo', 'local'].includes(String(provider || '').toLowerCase())) {
    errors.push('Unsupported external provider')
  }
  if (!isNonEmptyString(externalId)) {
    errors.push('External track identifier is required')
  }
  return errors
}

export function validateLikeBody(req) {
  const errors = []
  const { songId, track } = req.body || {}
  if (!songId && !track) {
    errors.push('Valid songId or track payload is required')
  } else if (songId && !isValidObjectId(songId)) {
    errors.push('Invalid songId format')
  } else if (!songId && (!track || typeof track !== 'object' || !isNonEmptyString(track.title))) {
    errors.push('Valid track metadata is required')
  }
  return errors
}

export function validateRecordPlayback(req) {
  const errors = []
  const { songId, track } = req.body || {}
  if (!songId && !track) {
    errors.push('Valid songId or track payload is required')
  } else if (songId && !isValidObjectId(songId)) {
    errors.push('Valid songId is required')
  } else if (!songId && (!track || typeof track !== 'object' || !isNonEmptyString(track.title))) {
    errors.push('Valid track metadata is required')
  }
  return errors
}
