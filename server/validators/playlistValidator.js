import { isNonEmptyString, isValidObjectId } from './common.js'

export function validateCreatePlaylist(req) {
  const errors = []
  const { name, description } = req.body || {}

  if (!isNonEmptyString(name)) {
    errors.push('Playlist name is required')
  } else if (name.trim().length > 80) {
    errors.push('Playlist name cannot exceed 80 characters')
  }

  if (description !== undefined) {
    if (typeof description !== 'string') {
      errors.push('Playlist description must be text')
    } else if (description.trim().length > 300) {
      errors.push('Playlist description cannot exceed 300 characters')
    }
  }

  return errors
}

export function validateUpdatePlaylist(req) {
  const errors = []
  if (!isValidObjectId(req.params?.id)) {
    errors.push('Invalid playlist ID format')
  }

  const { name, description } = req.body || {}
  if (name === undefined && description === undefined) {
    errors.push('Provide a playlist name or description to update')
  }

  if (name !== undefined) {
    if (!isNonEmptyString(name)) {
      errors.push('Playlist name cannot be empty')
    } else if (name.trim().length > 80) {
      errors.push('Playlist name cannot exceed 80 characters')
    }
  }

  if (description !== undefined) {
    if (typeof description !== 'string') {
      errors.push('Playlist description must be text')
    } else if (description.trim().length > 300) {
      errors.push('Playlist description cannot exceed 300 characters')
    }
  }

  return errors
}

export function validatePlaylistIdParam(req) {
  const errors = []
  if (!isValidObjectId(req.params?.id)) {
    errors.push('Invalid playlist ID format')
  }
  return errors
}

export function validateAddSongToPlaylist(req) {
  const errors = []
  if (!isValidObjectId(req.params?.id)) {
    errors.push('Invalid playlist ID format')
  }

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

export function validateRemoveSongFromPlaylist(req) {
  const errors = []
  if (!isValidObjectId(req.params?.id)) {
    errors.push('Invalid playlist ID format')
  }
  if (!isValidObjectId(req.params?.songId)) {
    errors.push('Invalid song ID format')
  }
  return errors
}
