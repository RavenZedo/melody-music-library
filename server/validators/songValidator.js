import { isValidObjectId } from './common.js'

export function validateSongQuery(req) {
  const errors = []
  const { page, limit } = req.query || {}

  if (page !== undefined) {
    const parsedPage = Number(page)
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      errors.push('Page must be a positive integer')
    }
  }

  if (limit !== undefined) {
    const parsedLimit = Number(limit)
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      errors.push('Limit must be an integer between 1 and 100')
    }
  }

  return errors
}

export function validateSongIdParam(req) {
  const errors = []
  if (!isValidObjectId(req.params?.id)) {
    errors.push('Invalid song ID format')
  }
  return errors
}
