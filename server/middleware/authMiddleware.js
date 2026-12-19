import jwt from 'jsonwebtoken'
import { getEnv } from '../config/env.js'
import User from '../models/User.js'
import { AppError } from './AppError.js'

export async function protect(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || ''
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please provide a Bearer token.', 401)
    }

    const token = authHeader.slice(7).trim()
    if (!token) {
      throw new AppError('Authentication token is missing.', 401)
    }

    const { jwtSecret } = getEnv()
    if (!jwtSecret) {
      throw new AppError('Server authentication is not properly configured.', 500)
    }

    const decoded = jwt.verify(token, jwtSecret)
    const user = await User.findById(decoded.userId).select('-password')

    if (!user) {
      throw new AppError('Account associated with this token no longer exists.', 401)
    }

    req.user = user
    next()
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please log in again.', 401))
    }
    if (err?.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid authentication token.', 401))
    }
    return next(err)
  }
}
