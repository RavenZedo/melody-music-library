import { getEnv } from '../config/env.js'
import { AppError } from './AppError.js'

export function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404))
}

export function errorHandler(err, _req, res, _next) {
  const { nodeEnv } = getEnv()

  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'
  let errors = err.errors || undefined

  if (err?.name === 'ValidationError') {
    statusCode = 400
    const validationMessages = Object.values(err.errors || {}).map((item) => item.message)
    message = validationMessages[0] || 'Validation failed'
    errors = validationMessages
  } else if (err?.name === 'CastError') {
    statusCode = 400
    message = `Invalid ${err.path || 'identifier'} format`
  } else if (err?.code === 11000) {
    statusCode = 409
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field'
    message = `An account or record with that ${duplicateField} already exists`
  } else if (err?.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Invalid authentication token'
  } else if (err?.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Your session has expired. Please log in again.'
  } else if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    statusCode = 400
    message = 'Malformed JSON payload'
  } else if (statusCode >= 500 && nodeEnv === 'production' && !err.isOperational) {
    message = 'An unexpected server error occurred'
  }

  const payload = {
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(nodeEnv === 'development' && err.stack ? { stack: err.stack } : {}),
  }

  res.status(statusCode).json(payload)
}
