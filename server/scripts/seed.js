import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectDB, disconnectDB } from '../config/db.js'
import { getEnv } from '../config/env.js'
import Song from '../models/Song.js'
import { DEMO_TRACKS } from './demoTracks.js'
import { generateDemoAssets } from './generateDemoAssets.js'

const __filename = fileURLToPath(import.meta.url)

export function buildSeedSongs() {
  return DEMO_TRACKS.map((track) => ({
    provider: 'local',
    externalId: track.slug,
    title: track.title,
    artist: track.artist,
    album: track.album,
    genre: track.genre,
    coverImage: `/covers/${track.slug}.svg`,
    audioUrl: `/audio/${track.slug}.wav`,
    duration: track.duration,
    playable: true,
  }))
}

export async function seedSongs() {
  await generateDemoAssets()
  const songs = buildSeedSongs()

  const operations = songs.map((song) => ({
    updateOne: {
      filter: { title: song.title, artist: song.artist, provider: 'local' },
      update: { $set: song },
      upsert: true,
    },
  }))

  const result = await Song.bulkWrite(operations)
  const totalCount = await Song.countDocuments()

  return {
    seededCount: songs.length,
    upsertedCount: result.upsertedCount || 0,
    modifiedCount: result.modifiedCount || 0,
    totalCount,
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === __filename

if (isDirectExecution) {
  const { mongodbUri } = getEnv()

  if (!mongodbUri) {
    console.error('[Melody Seed] MONGODB_URI is not set in server/.env. Aborting seed.')
    process.exit(1)
  }

  connectDB(mongodbUri)
    .then(async (dbResult) => {
      if (!dbResult.connected) {
        throw new Error(dbResult.error || 'Could not connect to MongoDB')
      }
      const summary = await seedSongs()
      console.log(
        `[Melody Seed] Done: ${summary.seededCount} demo tracks processed (${summary.upsertedCount} inserted, ${summary.modifiedCount} updated). Total songs in DB: ${summary.totalCount}`,
      )
    })
    .catch((err) => {
      console.error('[Melody Seed] Seed failed:', err.message)
      process.exitCode = 1
    })
    .finally(async () => {
      await disconnectDB()
    })
}
