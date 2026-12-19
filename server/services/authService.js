import jwt from 'jsonwebtoken'
import { getEnv } from '../config/env.js'
import { AppError } from '../middleware/AppError.js'
import User from '../models/User.js'

export function signToken(userId) {
  const { jwtSecret, jwtExpiresIn } = getEnv()
  if (!jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server', 500)
  }
  return jwt.sign({ userId: String(userId) }, jwtSecret, {
    expiresIn: jwtExpiresIn,
  })
}

export function sanitizeUser(user) {
  const likedSongs = []
  const likedTrackKeys = []

  for (const item of user.likedSongs || []) {
    if (item && typeof item === 'object' && item._id) {
      const idStr = String(item._id)
      likedSongs.push(idStr)
      likedTrackKeys.push(idStr)
      if (item.provider && item.externalId) {
        likedTrackKeys.push(`${item.provider}:${item.externalId}`)
      }
    } else if (item) {
      const idStr = String(item)
      likedSongs.push(idStr)
      likedTrackKeys.push(idStr)
    }
  }

  return {
    id: String(user._id),
    _id: String(user._id),
    name: user.name,
    email: user.email,
    likedSongs,
    likedTrackKeys,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export async function registerUser({ name, email, password }) {
  const normalizedEmail = email.toLowerCase().trim()
  const existing = await User.findOne({ email: normalizedEmail })
  if (existing) {
    throw new AppError('An account with this email already exists', 409)
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
  })

  const token = signToken(user._id)
  return {
    user: sanitizeUser(user),
    token,
  }
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim()
  const user = await User.findOne({ email: normalizedEmail })
    .select('+password')
    .populate({ path: 'likedSongs', select: 'provider externalId' })

  if (!user) {
    throw new AppError('Invalid email or password', 401)
  }

  const isMatch = await user.comparePassword(password)
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401)
  }

  const token = signToken(user._id)
  return {
    user: sanitizeUser(user),
    token,
  }
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId)
    .select('-password')
    .populate({ path: 'likedSongs', select: 'provider externalId' })
  if (!user) {
    throw new AppError('User not found', 404)
  }
  return sanitizeUser(user)
}
