import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { createApp } from '../app.js'
import { connectDB, disconnectDB } from '../config/db.js'
import ListeningHistory from '../models/ListeningHistory.js'
import Playlist from '../models/Playlist.js'
import Song from '../models/Song.js'
import User from '../models/User.js'
import { seedSongs } from '../scripts/seed.js'
import {
  clearJamendoCache,
  getJamendoTrackById,
  normalizeJamendoTrack,
  searchJamendoTracks,
} from '../services/musicProviders/jamendo.service.js'
import {
  getCombinedGenres,
  getRecommendations,
  getTrackByCompositeId,
  getTrending,
  searchCatalog,
} from '../services/musicProviders/musicProvider.service.js'
import {
  clearMusicBrainzCache,
  getMusicBrainzRecordingById,
  normalizeMusicBrainzRecording,
  searchMusicBrainzRecordings,
} from '../services/musicProviders/musicbrainz.service.js'

process.env.JWT_SECRET = 'melody-provider-test-jwt-secret-key-at-least-32-chars'
process.env.NODE_ENV = 'test'
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.JAMENDO_CLIENT_ID = 'test-jamendo-client-id'

let mongoServer
let app

function makeMockResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body
    },
    async text() {
      return JSON.stringify(body)
    },
  }
}

describe('External Music Provider Integration Tests', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create()
    await connectDB(mongoServer.getUri())
    app = createApp()
  })

  after(async () => {
    await disconnectDB()
    if (mongoServer) {
      await mongoServer.stop()
    }
  })

  beforeEach(async () => {
    clearJamendoCache()
    clearMusicBrainzCache()
    await Promise.all([
      User.deleteMany({}),
      Playlist.deleteMany({}),
      ListeningHistory.deleteMany({}),
      Song.deleteMany({}),
    ])
    await seedSongs()
  })

  describe('Jamendo Normalization, Search, Missing Artwork & Error Handling', () => {
    it('normalizes Jamendo tracks including missing artwork and unavailable audio URLs', () => {
      const complete = normalizeJamendoTrack({
        id: '198421',
        name: 'Solar Winds',
        artist_name: 'Nova Drift',
        album_name: 'Horizon',
        duration: 214,
        album_image: 'https://usercontent.jamendo.com/cover.jpg',
        audio: 'https://prod-1.storage.jamendo.com/track.mp3',
        shareurl: 'https://www.jamendo.com/track/198421',
        license_ccurl: 'https://creativecommons.org/licenses/by/3.0/',
        musicinfo: { tags: { genres: ['electronic', 'ambient'], vartags: ['chill'] } },
      })

      assert.equal(complete.id, 'jamendo:198421')
      assert.equal(complete.provider, 'jamendo')
      assert.equal(complete.playable, true)
      assert.equal(complete.playbackStatus, 'playable')
      assert.equal(complete.genre, 'Electronic')
      assert.equal(complete.duration, 214)

      const missingMedia = normalizeJamendoTrack({
        id: '999',
        name: 'Unstreamable Track',
        artist_name: 'Unknown',
        album_image: '',
        audio: '',
        duration: 0,
      })

      assert.equal(missingMedia.coverImage, null)
      assert.equal(missingMedia.audioUrl, null)
      assert.equal(missingMedia.playable, false)
      assert.equal(missingMedia.playbackStatus, 'unavailable')
    })

    it('searches Jamendo with pagination, caches identical queries, and handles rate limits', async () => {
      let fetchCalls = 0
      const mockFetch = async () => {
        fetchCalls += 1
        return makeMockResponse({
          headers: { status: 'success', code: 0, results_fullcount: 45 },
          results: Array.from({ length: 20 }, (_, i) => ({
            id: String(1000 + i),
            name: `Ambient Stream ${i + 1}`,
            artist_name: 'Echo Makers',
            album_name: 'Skyline',
            duration: 180 + i,
            album_image: i % 2 === 0 ? `https://example.com/img-${i}.jpg` : '',
            audio: `https://example.com/audio-${i}.mp3`,
            musicinfo: { tags: { genres: ['ambient'], vartags: [] } },
          })),
        })
      }

      const first = await searchJamendoTracks({ q: 'ambient', page: 2, limit: 20 }, mockFetch)
      assert.equal(first.tracks.length, 20)
      assert.equal(first.pagination.total, 45)
      assert.equal(first.pagination.totalPages, 3)
      assert.equal(first.pagination.hasNextPage, true)
      assert.equal(first.pagination.hasPrevPage, true)

      // Repeated identical search hits cache rather than issuing duplicate network call
      const cached = await searchJamendoTracks({ q: 'ambient', page: 2, limit: 20 }, mockFetch)
      assert.equal(cached.tracks.length, 20)
      assert.equal(fetchCalls, 1)

      await assert.rejects(
        () =>
          searchJamendoTracks(
            { q: 'ratelimit-query', page: 1, limit: 10 },
            async () => makeMockResponse({ error: 'Too many requests' }, 429),
          ),
        (err) => err.statusCode === 429,
      )
    })

    it('fetches individual Jamendo track and handles invalid ID or 404', async () => {
      await assert.rejects(() => getJamendoTrackById('not-numeric'), (err) => err.statusCode === 400)

      const track = await getJamendoTrackById('555', async () =>
        makeMockResponse({
          headers: { status: 'success', code: 0 },
          results: [
            {
              id: '555',
              name: 'Forest Echo',
              artist_name: 'Green Synth',
              album_name: 'Canopy',
              duration: 195,
              audio: 'https://example.com/555.mp3',
            },
          ],
        }),
      )
      assert.equal(track.id, 'jamendo:555')
      assert.equal(track.playable, true)
    })
  })

  describe('MusicBrainz Metadata Provider (Non-Playable Enforcement)', () => {
    it('never marks MusicBrainz metadata results as playable', async () => {
      const normalized = normalizeMusicBrainzRecording({
        id: '12345678-1234-1234-1234-1234567890ab',
        title: 'Digital Love',
        length: 301000,
        'artist-credit': [{ name: 'Daft Punk', joinphrase: '' }],
        releases: [
          {
            id: 'abcd1234-1234-1234-1234-1234567890ab',
            title: 'Discovery',
            date: '2001-03-12',
            'cover-art-archive': { front: true, artwork: true },
          },
        ],
        tags: [{ name: 'french house', count: 12 }],
      })

      assert.equal(normalized.provider, 'musicbrainz')
      assert.equal(normalized.playable, false)
      assert.equal(normalized.playbackStatus, 'metadata_only')
      assert.equal(normalized.audioUrl, null)
      assert.equal(normalized.duration, 301)
      assert.match(normalized.coverImage, /coverartarchive\.org/)

      const searchRes = await searchMusicBrainzRecordings(
        { artist: 'Daft Punk', title: 'Digital Love' },
        async () =>
          makeMockResponse({
            count: 1,
            recordings: [
              {
                id: '12345678-1234-1234-1234-1234567890ab',
                title: 'Digital Love',
                length: 301000,
                'artist-credit': [{ name: 'Daft Punk' }],
                releases: [{ id: 'r1', title: 'Discovery' }],
              },
            ],
          }),
      )
      assert.equal(searchRes.tracks.length, 1)
      assert.equal(searchRes.tracks[0].playable, false)

      const single = await getMusicBrainzRecordingById(
        '12345678-1234-1234-1234-1234567890ab',
        async () =>
          makeMockResponse({
            id: '12345678-1234-1234-1234-1234567890ab',
            title: 'Digital Love',
            'artist-credit': [{ name: 'Daft Punk' }],
          }),
      )
      assert.equal(single.playable, false)
      assert.equal(single.audioUrl, null)
    })
  })

  describe('Provider Aggregator, Playlists, Likes & Playback History for External Tracks', () => {
    it('aggregates local + Jamendo + MusicBrainz metadata cleanly without 4-song limit', async () => {
      const fakeJamendoTracks = Array.from({ length: 15 }, (_, idx) => ({
        id: `jamendo:${200 + idx}`,
        provider: 'jamendo',
        providerName: 'Jamendo',
        externalId: String(200 + idx),
        title: `Acoustic Horizon ${idx + 1}`,
        artist: 'Indie Collective',
        album: 'Open Skies',
        genre: 'Acoustic',
        coverImage: null,
        audioUrl: `https://example.com/stream-${idx}.mp3`,
        duration: 160,
        playable: true,
        playbackStatus: 'playable',
      }))

      const result = await searchCatalog(
        { q: 'Acoustic', page: 1, limit: 20 },
        {
          isJamendoConfigured: () => true,
          searchJamendoTracks: async () => ({
            tracks: fakeJamendoTracks,
            pagination: { page: 1, limit: 20, total: 50, totalPages: 3, hasNextPage: true, hasPrevPage: false },
          }),
          searchMusicBrainzRecordings: async () => ({ tracks: [], pagination: { total: 0 } }),
        },
      )

      assert.ok(result.tracks.length > 4)
      assert.equal(result.pagination.hasNextPage, true)

      const compositeLocal = await getTrackByCompositeId(
        `local:${(await Song.findOne({ provider: 'local' }))._id}`,
      )
      assert.equal(compositeLocal.provider, 'local')

      const genres = await getCombinedGenres()
      assert.ok(genres.includes('Synthwave'))
      assert.ok(genres.includes('Electronic'))

      const trending = await getTrending(
        {},
        {
          isJamendoConfigured: () => false,
        },
      )
      assert.equal(trending.provider, 'local')
      assert.ok(trending.tracks.length >= 12)

      const recs = await getRecommendations(
        { limit: 10 },
        {
          isJamendoConfigured: () => false,
        },
      )
      assert.equal(recs.tracks.length, 10)
    })

    it('adds external Jamendo tracks to playlists, likes/unlikes them, records playback, and rejects metadata-only tracks', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'External Tester',
        email: 'external@melody.test',
        password: 'Password123',
      })
      assert.equal(reg.status, 201)
      const token = reg.body.data.token

      const playlistRes = await request(app)
        .post('/api/playlists')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Jamendo Favourites', description: 'External + Local mix' })
      assert.equal(playlistRes.status, 201)
      const playlistId = playlistRes.body.data.playlist._id

      const jamendoTrack = {
        provider: 'jamendo',
        externalId: '887766',
        title: 'Ocean Breeze (CC)',
        artist: 'Coastal Synth',
        album: 'Open Waves',
        genre: 'Ambient',
        coverImage: 'https://usercontent.jamendo.com/887766.jpg',
        audioUrl: 'https://prod-1.storage.jamendo.com/887766.mp3',
        duration: 215,
        playable: true,
        licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
        shareUrl: 'https://www.jamendo.com/track/887766',
      }

      // Add external track to playlist -> upserted into MongoDB Songs collection
      const addRes = await request(app)
        .post(`/api/playlists/${playlistId}/songs`)
        .set('Authorization', `Bearer ${token}`)
        .send({ track: jamendoTrack })
      assert.equal(addRes.status, 200)
      assert.equal(addRes.body.data.playlist.songs.length, 1)
      const savedSong = addRes.body.data.playlist.songs[0]
      assert.equal(savedSong.provider, 'jamendo')
      assert.equal(savedSong.externalId, '887766')

      // Reject adding a metadata-only MusicBrainz track to playlist
      const mbAddReject = await request(app)
        .post(`/api/playlists/${playlistId}/songs`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          track: {
            provider: 'musicbrainz',
            externalId: '12345678-1234-1234-1234-1234567890ab',
            title: 'Commercial Metadata Song',
            artist: 'Famous Band',
            playable: false,
            audioUrl: null,
          },
        })
      assert.equal(mbAddReject.status, 400)

      // Like external Jamendo track and verify /api/users/liked-songs
      const likeRes = await request(app)
        .post('/api/users/liked-songs')
        .set('Authorization', `Bearer ${token}`)
        .send({ track: jamendoTrack })
      assert.equal(likeRes.status, 200)
      assert.ok(likeRes.body.data.likedTrackKeys.includes('jamendo:887766'))

      // Record external playback in ListeningHistory
      const playRes = await request(app)
        .post('/api/users/history')
        .set('Authorization', `Bearer ${token}`)
        .send({ track: jamendoTrack })
      assert.equal(playRes.status, 201)
      assert.equal(playRes.body.data.entry.song.externalId, '887766')

      // Unlike external track by provider/externalId
      const unlikeRes = await request(app)
        .delete('/api/users/liked-songs/external/jamendo/887766')
        .set('Authorization', `Bearer ${token}`)
      assert.equal(unlikeRes.status, 200)
      assert.equal(unlikeRes.body.data.likedSongs.length, 0)

      // Remove external track from playlist
      const removeRes = await request(app)
        .delete(`/api/playlists/${playlistId}/songs/${savedSong._id}`)
        .set('Authorization', `Bearer ${token}`)
      assert.equal(removeRes.status, 200)
      assert.equal(removeRes.body.data.playlist.songs.length, 0)
    })

    it('validates /api/music query parameters and returns local results cleanly', async () => {
      const invalidSource = await request(app).get('/api/music/search?source=spotify')
      assert.equal(invalidSource.status, 400)

      const invalidPage = await request(app).get('/api/music/search?page=0')
      assert.equal(invalidPage.status, 400)

      const localSearch = await request(app).get('/api/music/search?source=local&q=Midnight')
      assert.equal(localSearch.status, 200)
      assert.equal(localSearch.body.data.tracks.length, 1)
      assert.equal(localSearch.body.data.tracks[0].provider, 'local')

      const genresRes = await request(app).get('/api/music/genres')
      assert.equal(genresRes.status, 200)
      assert.ok(genresRes.body.data.genres.length >= 12)
    })
  })
})
