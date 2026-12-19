import { getDBStatus } from '../config/db.js'
import { getEnv } from '../config/env.js'

export function getHealth(_req, res) {
  const database = getDBStatus()
  const { nodeEnv } = getEnv()
  const isHealthy = database.connected

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    server: {
      status: 'running',
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      environment: nodeEnv,
    },
    database,
    timestamp: new Date().toISOString(),
  })
}
