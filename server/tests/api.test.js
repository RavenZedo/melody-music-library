import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import jwt from 'jsonwebtoken'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { createApp } from '../app.js'
import { connectDB, disconnectDB } from '../config/db.js'
import ListeningHistory from '../models/ListeningHistory.js'
import Playlist from '../models/Playlist.js'
import Song from '../models/Song.js'
import User from '../models/User.js'
import { seedSongs } from '../scripts/seed.js'

process.env.JWT_SECRET = 'melody-test-suite-jwt-secret-key-at-least-32-chars'
process.env.NODE_ENV = 'test'
process.env.CLIENT_URL = 'http://localhost:5173'

let mongoServer
let app

async function registerTestUser(overrides = {}) {
  const payload = {
    name: overrides.name || 'Aria Listener',
    email: overrides.email || `aria-${Date.now()}-${Math.random()}@melody.test`,
    password: overrides.password || 'MelodyPass123!',
  }

  const res = await request(app).post('/api/auth/register').send(payload)
  return { res, payload }
}

describe('Melody Backend API Integration Tests', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create()
    const uri = mongoServer.getUri()
    const dbStatus = await connectDB(uri)
    assert.equal(dbStatus.connected, true)
    app = createApp()
  })

  after(async () => {
    await disconnectDB()
    if (mongoServer) {
      await mongoServer.stop()
    }
  })

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Playlist.deleteMany({}),
      ListeningHistory.deleteMany({}),
      Song.deleteMany({}),
    ])
    await seedSongs()
  })

  describe('Health & Media Static Assets', () => {
    it('reports running server status and connected MongoDB status on GET /api/health', async () => {
      const res = await request(app).get('/api/health')
      assert.equal(res.status, 200)
      assert.equal(res.body.success, true)
      assert.equal(res.body.server.status, 'running')
      assert.equal(res.body.database.connected, true)
      assert.equal(res.body.database.status, 'connected')
    })

    it('serves generated playable WAV demo audio and SVG album covers', async () => {
      const audioRes = await request(app).get('/audio/midnight-pulse.wav')
      assert.equal(audioRes.status, 200)
      assert.match(audioRes.headers['content-type'], /audio\/wav|audio\/x-wav/)
      assert.equal(audioRes.body.subarray(0, 4).toString('ascii'), 'RIFF')

      const coverRes = await request(app).get('/covers/midnight-pulse.svg')
      assert.equal(coverRes.status, 200)
      assert.match(coverRes.headers['content-type'], /image\/svg\+xml/)
    })
  })

  describe('Authentication & Protected Access', () => {
    it('registers a user, hashes password, and rejects duplicate emails', async () => {
      const { res } = await registerTestUser({
        name: 'Elena Vance',
        email: 'elena@melody.test',
      })

      assert.equal(res.status, 201)
      assert.equal(res.body.success, true)
      assert.ok(res.body.data.token)
      assert.equal(res.body.data.user.email, 'elena@melody.test')
      assert.equal(res.body.data.user.password, undefined)

      const savedUser = await User.findOne({ email: 'elena@melody.test' }).select('+password')
      assert.ok(savedUser.password.startsWith('$2'))
      assert.notEqual(savedUser.password, 'MelodyPass123!')

      const dupRes = await request(app).post('/api/auth/register').send({
        name: 'Elena Clone',
        email: 'elena@melody.test',
        password: 'AnotherPassword123',
      })
      assert.equal(dupRes.status, 409)
    })

    it('logs in valid users and rejects invalid credentials or malformed payloads', async () => {
      await registerTestUser({
        name: 'Marcus Cole',
        email: 'marcus@melody.test',
        password: 'CorrectPassword123',
      })

      const loginOk = await request(app).post('/api/auth/login').send({
        email: 'marcus@melody.test',
        password: 'CorrectPassword123',
      })
      assert.equal(loginOk.status, 200)
      assert.ok(loginOk.body.data.token)

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'marcus@melody.test',
        password: 'WrongPassword',
      })
      assert.equal(wrongPass.status, 401)

      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'missing@melody.test',
        password: 'CorrectPassword123',
      })
      assert.equal(unknownEmail.status, 401)

      const invalidEmail = await request(app).post('/api/auth/login').send({
        email: 'not-an-email',
        password: '',
      })
      assert.equal(invalidEmail.status, 400)
    })

    it('blocks protected endpoints without a valid JWT and accepts authenticated requests', async () => {
      const noToken = await request(app).get('/api/auth/me')
      assert.equal(noToken.status, 401)

      const expiredToken = jwt.sign({ userId: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET, {
        expiresIn: '-10s',
      })
      const expiredRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
      assert.equal(expiredRes.status, 401)

      const { res: reg } = await registerTestUser({ email: 'protected@melody.test' })
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.data.token}`)
      assert.equal(meRes.status, 200)
      assert.equal(meRes.body.data.user.email, 'protected@melody.test')
    })
  })

  describe('Music Library & Search APIs', () => {
    it('fetches seeded songs with pagination, genre filtering, search, and single song details', async () => {
      const listRes = await request(app).get('/api/songs?page=1&limit=5')
      assert.equal(listRes.status, 200)
      assert.equal(listRes.body.data.songs.length, 5)
      assert.equal(listRes.body.data.pagination.total, 12)
      assert.equal(listRes.body.data.pagination.hasNextPage, true)

      const genreRes = await request(app).get('/api/songs?genre=Synthwave')
      assert.equal(genreRes.status, 200)
      assert.equal(genreRes.body.data.songs.length, 2)
      assert.ok(genreRes.body.data.songs.every((song) => song.genre === 'Synthwave'))

      const searchRes = await request(app).get('/api/songs/search?q=Windowpane')
      assert.equal(searchRes.status, 200)
      assert.equal(searchRes.body.data.songs.length, 1)
      assert.equal(searchRes.body.data.songs[0].title, 'Rainy Windowpane (Demo)')

      const genresList = await request(app).get('/api/songs/genres')
      assert.equal(genresList.status, 200)
      assert.equal(genresList.body.data.genres.length, 6)

      const firstSongId = searchRes.body.data.songs[0]._id
      const detailRes = await request(app).get(`/api/songs/${firstSongId}`)
      assert.equal(detailRes.status, 200)
      assert.equal(detailRes.body.data.song._id, firstSongId)
    })

    it('returns 400 for invalid song IDs and 404 for unknown song IDs', async () => {
      const badId = await request(app).get('/api/songs/invalid-id')
      assert.equal(badId.status, 400)

      const missingId = await request(app).get('/api/songs/507f1f77bcf86cd799439011')
      assert.equal(missingId.status, 404)
    })
  })

  describe('Playlist CRUD & Ownership Authorization', () => {
    it('supports full playlist CRUD and song management while enforcing owner authorization', async () => {
      const { res: ownerReg } = await registerTestUser({ email: 'owner@melody.test' })
      const { res: otherReg } = await registerTestUser({ email: 'other@melody.test' })
      const ownerToken = ownerReg.body.data.token
      const otherToken = otherReg.body.data.token

      const songsRes = await request(app).get('/api/songs?limit=3')
      const songA = songsRes.body.data.songs[0]
      const songB = songsRes.body.data.songs[1]

      const createRes = await request(app)
        .post('/api/playlists')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Late Night Coding', description: 'Focus tracks' })
      assert.equal(createRes.status, 201)
      const playlistId = createRes.body.data.playlist._id

      const myPlaylists = await request(app)
        .get('/api/playlists')
        .set('Authorization', `Bearer ${ownerToken}`)
      assert.equal(myPlaylists.status, 200)
      assert.equal(myPlaylists.body.data.playlists.length, 1)

      const addSongRes = await request(app)
        .post(`/api/playlists/${playlistId}/songs`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ songId: songA._id })
      assert.equal(addSongRes.status, 200)
      assert.equal(addSongRes.body.data.playlist.songs.length, 1)

      const dupSongRes = await request(app)
        .post(`/api/playlists/${playlistId}/songs`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ songId: songA._id })
      assert.equal(dupSongRes.status, 409)

      const otherEditAttempt = await request(app)
        .put(`/api/playlists/${playlistId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ name: 'Hijacked Playlist' })
      assert.equal(otherEditAttempt.status, 403)

      const otherAddAttempt = await request(app)
        .post(`/api/playlists/${playlistId}/songs`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ songId: songB._id })
      assert.equal(otherAddAttempt.status, 403)

      const updateRes = await request(app)
        .put(`/api/playlists/${playlistId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Deep Focus Mix', description: 'Updated description' })
      assert.equal(updateRes.status, 200)
      assert.equal(updateRes.body.data.playlist.name, 'Deep Focus Mix')

      const removeSongRes = await request(app)
        .delete(`/api/playlists/${playlistId}/songs/${songA._id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
      assert.equal(removeSongRes.status, 200)
      assert.equal(removeSongRes.body.data.playlist.songs.length, 0)

      const otherDeleteAttempt = await request(app)
        .delete(`/api/playlists/${playlistId}`)
        .set('Authorization', `Bearer ${otherToken}`)
      assert.equal(otherDeleteAttempt.status, 403)

      const deleteRes = await request(app)
        .delete(`/api/playlists/${playlistId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
      assert.equal(deleteRes.status, 200)

      const getDeleted = await request(app)
        .get(`/api/playlists/${playlistId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
      assert.equal(getDeleted.status, 404)
    })
  })

  describe('Liked Songs, Listening History & Dashboard Stats', () => {
    it('likes/unlikes songs, records playback history, and aggregates dashboard statistics', async () => {
      const { res: reg } = await registerTestUser({ email: 'listener@melody.test' })
      const token = reg.body.data.token

      const songsRes = await request(app).get('/api/songs?limit=4')
      const [song1, song2] = songsRes.body.data.songs

      const likeRes = await request(app)
        .post(`/api/users/liked-songs/${song1._id}`)
        .set('Authorization', `Bearer ${token}`)
      assert.equal(likeRes.status, 200)
      assert.equal(likeRes.body.data.likedSongs.length, 1)

      const likedListRes = await request(app)
        .get('/api/users/liked-songs')
        .set('Authorization', `Bearer ${token}`)
      assert.equal(likedListRes.status, 200)
      assert.equal(likedListRes.body.data.likedSongs[0]._id, song1._id)

      const play1 = await request(app)
        .post('/api/users/history')
        .set('Authorization', `Bearer ${token}`)
        .send({ songId: song1._id })
      assert.equal(play1.status, 201)

      const play2 = await request(app)
        .post('/api/users/history')
        .set('Authorization', `Bearer ${token}`)
        .send({ songId: song2._id })
      assert.equal(play2.status, 201)

      const historyRes = await request(app)
        .get('/api/users/history')
        .set('Authorization', `Bearer ${token}`)
      assert.equal(historyRes.status, 200)
      assert.equal(historyRes.body.data.history.length, 2)
      assert.equal(historyRes.body.data.history[0].song._id, song2._id)

      const dashboardRes = await request(app)
        .get('/api/users/dashboard')
        .set('Authorization', `Bearer ${token}`)
      assert.equal(dashboardRes.status, 200)
      assert.equal(dashboardRes.body.data.stats.likedSongsCount, 1)
      assert.equal(dashboardRes.body.data.stats.totalPlays, 2)
      assert.equal(dashboardRes.body.data.stats.uniqueSongsPlayed, 2)

      const unlikeRes = await request(app)
        .delete(`/api/users/liked-songs/${song1._id}`)
        .set('Authorization', `Bearer ${token}`)
      assert.equal(unlikeRes.status, 200)
      assert.equal(unlikeRes.body.data.likedSongs.length, 0)
    })
  })

  describe('Error Handling & Database Disconnection Resilience', () => {
    it('returns 404 for unknown routes, 400 for malformed JSON, and hides stacks in production', async () => {
      const notFoundRes = await request(app).get('/api/does-not-exist')
      assert.equal(notFoundRes.status, 404)
      assert.equal(notFoundRes.body.success, false)

      const prevEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'
      try {
        const malformedRes = await request(app)
          .post('/api/auth/login')
          .set('Content-Type', 'application/json')
          .send('{"email": "bad-json"')
        assert.equal(malformedRes.status, 400)
        assert.equal(malformedRes.body.stack, undefined)
      } finally {
        process.env.NODE_ENV = prevEnv
      }
    })

    it('reports degraded status on /api/health and returns 503 on DB routes when MongoDB is disconnected', async () => {
      await disconnectDB()
      try {
        const healthRes = await request(app).get('/api/health')
        assert.equal(healthRes.status, 503)
        assert.equal(healthRes.body.server.status, 'running')
        assert.equal(healthRes.body.database.connected, false)
        assert.equal(healthRes.body.database.status, 'disconnected')

        const songsRes = await request(app).get('/api/songs')
        assert.equal(songsRes.status, 503)
        assert.equal(songsRes.body.success, false)
      } finally {
        const reconnect = await connectDB(mongoServer.getUri())
        assert.equal(reconnect.connected, true)
      }
    })
  })
})
