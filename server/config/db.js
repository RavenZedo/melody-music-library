import mongoose from 'mongoose'

const STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

let listenersRegistered = false
let lastConnectionError = null

function registerConnectionListeners() {
  if (listenersRegistered) return
  listenersRegistered = true

  mongoose.connection.on('connected', () => {
    lastConnectionError = null
  })

  mongoose.connection.on('error', (err) => {
    lastConnectionError = err?.message || 'MongoDB connection error'
  })

  mongoose.connection.on('disconnected', () => {
    if (!lastConnectionError) {
      lastConnectionError = 'MongoDB disconnected'
    }
  })
}

export async function connectDB(uri = process.env.MONGODB_URI) {
  registerConnectionListeners()

  if (!uri) {
    lastConnectionError = 'MONGODB_URI environment variable is not set'
    return { connected: false, error: lastConnectionError }
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    })
    lastConnectionError = null
    return { connected: true, error: null }
  } catch (err) {
    lastConnectionError = err?.message || 'Failed to connect to MongoDB'
    return { connected: false, error: lastConnectionError }
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export function getDBStatus() {
  const readyState = mongoose.connection.readyState
  const status = STATE_LABELS[readyState] || 'unknown'
  const connected = readyState === 1

  return {
    status,
    connected,
    readyState,
    ...(connected || !lastConnectionError ? {} : { message: lastConnectionError }),
  }
}
