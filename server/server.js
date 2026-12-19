import { createApp } from './app.js'
import { connectDB, disconnectDB } from './config/db.js'
import { getEnv } from './config/env.js'

const { port, mongodbUri, nodeEnv } = getEnv()
const app = createApp()

let server

async function startServer() {
  const dbResult = await connectDB(mongodbUri)
  if (dbResult.connected) {
    console.log('[Melody API] Connected to MongoDB')
  } else {
    console.warn(`[Melody API] MongoDB connection unavailable: ${dbResult.error}`)
  }

  server = app.listen(port, () => {
    console.log(`[Melody API] Server listening on port ${port} (${nodeEnv})`)
  })
}

async function shutdown(signal) {
  console.log(`\n[Melody API] Received ${signal}, shutting down gracefully...`)
  if (server) {
    await new Promise((resolve) => server.close(resolve))
  }
  await disconnectDB()
  process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

startServer().catch((err) => {
  console.error('[Melody API] Fatal startup error:', err.message)
  process.exit(1)
})
