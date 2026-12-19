import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { getEnv } from './config/env.js'
import { AppError } from './middleware/AppError.js'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'
import authRoutes from './routes/authRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import musicRoutes from './routes/musicRoutes.js'
import playlistRoutes from './routes/playlistRoutes.js'
import songRoutes from './routes/songRoutes.js'
import userRoutes from './routes/userRoutes.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export function createApp() {
  const app = express()
  const { allowedOrigins } = getEnv()

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  )

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true)
        }
        return callback(new AppError(`CORS origin not allowed: ${origin}`, 403))
      },
      credentials: true,
    }),
  )

  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  app.use(express.static(path.resolve(__dirname, 'public')))

  app.use('/api/health', healthRoutes)
  app.use('/api/auth', authRoutes)
  app.use('/api/songs', songRoutes)
  app.use('/api/music', musicRoutes)
  app.use('/api/playlists', playlistRoutes)
  app.use('/api/users', userRoutes)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
