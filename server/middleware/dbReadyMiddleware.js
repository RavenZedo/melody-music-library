import mongoose from 'mongoose'
import { AppError } from './AppError.js'

export function requireDatabase(_req, _res, next) {
  if (mongoose.connection.readyState !== 1) {
    return next(
      new AppError(
        'Database connection is currently unavailable. Please try again shortly.',
        503,
      ),
    )
  }
  return next()
}
