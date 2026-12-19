import { isNonEmptyString } from './common.js'

const VALID_SOURCES = new Set(['all', 'jamendo', 'local', 'musicbrainz'])

export function validateMusicSearchQuery(req) {
  const errors = []
  const { q, title, artist, album, genre, source, page, limit } = req.query || {}

  for (const [label, value] of [
    ['q', q],
    ['title', title],
    ['artist', artist],
    ['album', album],
    ['genre', genre],
  ]) {
    if (value !== undefined && String(value).length > 120) {
      errors.push(`${label} query cannot exceed 120 characters`)
    }
  }

  if (source !== undefined && !VALID_SOURCES.has(String(source).toLowerCase())) {
    errors.push('source must be one of: all, jamendo, local, musicbrainz')
  }

  if (page !== undefined) {
    const parsedPage = Number(page)
    if (!Number.isInteger(parsedPage) || parsedPage < 1 || parsedPage > 500) {
      errors.push('page must be an integer between 1 and 500')
    }
  }

  if (limit !== undefined) {
    const parsedLimit = Number(limit)
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      errors.push('limit must be an integer between 1 and 50')
    }
  }

  return errors
}

export function validateMusicTrackParam(req) {
  const errors = []
  if (!isNonEmptyString(req.params?.id)) {
    errors.push('Track identifier is required')
  }
  return errors
}
