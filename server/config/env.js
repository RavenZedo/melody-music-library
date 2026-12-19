import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../.env') })

export function getEnv() {
  const nodeEnv = process.env.NODE_ENV || 'development'
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  const rawJamendoId = (process.env.JAMENDO_CLIENT_ID || '').trim()
  const jamendoClientId =
    rawJamendoId && !rawJamendoId.startsWith('your_') ? rawJamendoId : ''

  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv,
    mongodbUri: process.env.MONGODB_URI || '',
    jwtSecret: process.env.JWT_SECRET || '',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
    allowedOrigins,
    jamendoClientId,
    jamendoApiBaseUrl: (
      process.env.JAMENDO_API_BASE_URL || 'https://api.jamendo.com/v3.0'
    ).replace(/\/+$/, ''),
    musicBrainzApiBaseUrl: (
      process.env.MUSICBRAINZ_API_BASE_URL || 'https://musicbrainz.org/ws/2'
    ).replace(/\/+$/, ''),
    musicBrainzUserAgent:
      process.env.MUSICBRAINZ_USER_AGENT ||
      'MelodyMusicLibrary/1.0 (https://github.com/melody-music-library)',
  }
}
