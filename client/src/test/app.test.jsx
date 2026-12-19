import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App'
import MusicPlayer from '../components/MusicPlayer'
import SongCard from '../components/SongCard'
import { AuthProvider } from '../context/AuthContext'
import { PlayerProvider } from '../context/PlayerContext'
import { TOKEN_STORAGE_KEY } from '../services/api'
import * as authService from '../services/authService'
import * as musicService from '../services/musicService'
import * as playlistService from '../services/playlistService'
import * as userService from '../services/userService'

vi.mock('../services/authService', () => ({
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  getCurrentUserRequest: vi.fn(),
}))

vi.mock('../services/musicService', () => ({
  searchMusicCatalog: vi.fn(),
  fetchMusicTrack: vi.fn(),
  fetchMusicGenres: vi.fn(),
  fetchTrendingMusic: vi.fn(),
  fetchMusicRecommendations: vi.fn(),
}))

vi.mock('../services/playlistService', () => ({
  fetchPlaylists: vi.fn(),
  fetchPlaylistById: vi.fn(),
  createPlaylist: vi.fn(),
  updatePlaylist: vi.fn(),
  deletePlaylist: vi.fn(),
  addSongToPlaylist: vi.fn(),
  removeSongFromPlaylist: vi.fn(),
}))

vi.mock('../services/userService', () => ({
  fetchLikedSongs: vi.fn(),
  likeSong: vi.fn(),
  unlikeSong: vi.fn(),
  fetchListeningHistory: vi.fn(),
  recordPlayback: vi.fn(),
  fetchDashboardStats: vi.fn(),
}))

const LOCAL_TRACK = {
  _id: 'song-1',
  id: 'song-1',
  provider: 'local',
  providerName: 'Melody Local',
  title: 'Midnight Pulse (Demo)',
  artist: 'Melody Synth Lab',
  album: 'Melody Synthwave Demo',
  genre: 'Synthwave',
  coverImage: '/covers/midnight-pulse.svg',
  audioUrl: '/audio/midnight-pulse.wav',
  duration: 18,
  playable: true,
}

const JAMENDO_TRACK = {
  _id: null,
  id: 'jamendo:12345',
  provider: 'jamendo',
  providerName: 'Jamendo',
  externalId: '12345',
  title: 'Solar Winds',
  artist: 'Nova Drift',
  album: 'Open Horizon',
  genre: 'Electronic',
  coverImage: null, // tests missing artwork fallback
  audioUrl: 'https://prod-1.storage.jamendo.com/track.mp3',
  duration: 214,
  playable: true,
  licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
}

const MUSICBRAINZ_METADATA_TRACK = {
  _id: null,
  id: 'musicbrainz:abcd-1234',
  provider: 'musicbrainz',
  providerName: 'MusicBrainz',
  externalId: 'abcd-1234',
  title: 'Digital Love',
  artist: 'Daft Punk',
  album: 'Discovery',
  genre: 'French House',
  coverImage: null,
  audioUrl: null,
  duration: 301,
  playable: false,
  playbackStatus: 'metadata_only',
  unavailableReason: 'MusicBrainz is metadata-only. Legal audio streaming is unavailable.',
  shareUrl: 'https://musicbrainz.org/recording/abcd-1234',
}

let latestAudioInstance = null

function createMockAudioClass() {
  return class MockAudio {
    constructor() {
      this.src = ''
      this.paused = true
      this.currentTime = 0
      this.duration = 18
      this.volume = 0.8
      this.muted = false
      this.listeners = {}
      latestAudioInstance = this
    }

    addEventListener(event, cb) {
      this.listeners[event] = cb
    }

    removeEventListener(event) {
      delete this.listeners[event]
    }

    play() {
      this.paused = false
      return Promise.resolve()
    }

    pause() {
      this.paused = true
    }

    emit(event) {
      this.listeners[event]?.()
    }
  }
}

function renderWithProviders(initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <PlayerProvider>
          <AppRoutes />
        </PlayerProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('Melody Frontend Tests', () => {
  beforeEach(() => {
    latestAudioInstance = null
    window.Audio = createMockAudioClass()
    userService.recordPlayback.mockResolvedValue({})
    musicService.fetchMusicGenres.mockResolvedValue(['Electronic', 'Synthwave', 'Ambient', 'Acoustic'])
  })

  it('validates login form and redirects unauthenticated users from protected Home to Login', async () => {
    const user = userEvent.setup()
    renderWithProviders('/')

    expect(await screen.findByRole('heading', { name: /sign in to melody/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^sign in$/i }))
    expect(screen.getByText(/email address is required/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()

    authService.loginRequest.mockResolvedValue({
      token: 'jwt-token',
      user: { id: 'u1', name: 'Samira', email: 'samira@melody.test', likedSongs: [], likedTrackKeys: [] },
    })
    userService.fetchDashboardStats.mockResolvedValue({
      stats: {
        likedSongsCount: 2,
        playlistsCount: 1,
        totalPlays: 5,
        totalLibrarySongs: 12,
        topGenre: 'Synthwave',
      },
      recentHistory: [],
      recentPlaylists: [],
    })
    musicService.fetchTrendingMusic.mockResolvedValue({
      tracks: [LOCAL_TRACK, JAMENDO_TRACK],
      pagination: { page: 1, totalPages: 1, total: 2 },
    })
    musicService.fetchMusicRecommendations.mockResolvedValue({
      tracks: [JAMENDO_TRACK],
    })

    await user.type(screen.getByLabelText(/email address/i), 'samira@melody.test')
    await user.type(screen.getByLabelText(/^password$/i), 'Password123')
    await user.click(screen.getByRole('button', { name: /^sign in$/i }))

    expect(await screen.findByText(/welcome back, samira/i)).toBeInTheDocument()
    expect(screen.getAllByText('Solar Winds').length).toBeGreaterThan(0)
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt-token')
  })

  it('validates registration password matching and blocks invalid submit', async () => {
    const user = userEvent.setup()
    renderWithProviders('/register')

    await user.type(screen.getByLabelText(/full name/i), 'Devon Lee')
    await user.type(screen.getByLabelText(/email address/i), 'devon@melody.test')
    await user.type(screen.getByLabelText(/^password$/i), 'Secret123')
    await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    expect(authService.registerRequest).not.toHaveBeenCalled()
  })

  it('renders Explore catalog with genre filter, pagination, and API retry', async () => {
    const user = userEvent.setup()
    musicService.fetchTrendingMusic
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValue({
        tracks: [LOCAL_TRACK, JAMENDO_TRACK],
        pagination: { page: 1, totalPages: 3, total: 45, hasNextPage: true, hasPrevPage: false },
      })

    renderWithProviders('/explore')

    expect(await screen.findByText(/could not load catalog/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByText('Solar Winds')).toBeInTheDocument()
    expect(screen.getByText(/no artwork/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Electronic' }))
    await waitFor(() => {
      expect(musicService.fetchTrendingMusic).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        genre: 'Electronic',
      })
    })

    await user.click(screen.getByRole('button', { name: /^next$/i }))
    await waitFor(() => {
      expect(musicService.fetchTrendingMusic).toHaveBeenCalledWith({
        page: 2,
        limit: 20,
        genre: 'Electronic',
      })
    })
  })

  it('renders Search with playable Jamendo tracks and clearly separates non-playable MusicBrainz metadata', async () => {
    const user = userEvent.setup()
    musicService.searchMusicCatalog
      .mockResolvedValueOnce({
        tracks: [JAMENDO_TRACK],
        metadataTracks: [MUSICBRAINZ_METADATA_TRACK],
        pagination: { page: 1, totalPages: 1, total: 1 },
        providers: { jamendo: { configured: true, available: true } },
      })
      .mockResolvedValueOnce({
        tracks: [],
        metadataTracks: [],
        pagination: { page: 1, totalPages: 1, total: 0 },
        providers: { jamendo: { configured: true, available: true } },
      })

    renderWithProviders('/search')

    expect(await screen.findByText('Solar Winds')).toBeInTheDocument()
    expect(screen.getByText('Digital Love')).toBeInTheDocument()
    expect(screen.getByText(/metadata encyclopedia results/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /play digital love/i })).not.toBeInTheDocument()

    const searchInputs = screen.getAllByLabelText(/search music library/i)
    await user.type(searchInputs[1], 'NonexistentTrackXYZ')

    expect(await screen.findByText(/no matching songs found/i)).toBeInTheDocument()
  })

  it('supports playlist creation, editing, and deletion on Playlists page', async () => {
    const user = userEvent.setup()
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-jwt')
    authService.getCurrentUserRequest.mockResolvedValue({
      id: 'u1',
      name: 'Alex',
      email: 'alex@melody.test',
      likedSongs: [],
      likedTrackKeys: [],
    })
    playlistService.fetchPlaylists.mockResolvedValue([])
    playlistService.createPlaylist.mockResolvedValue({
      _id: 'pl-1',
      name: 'Coding Vibes',
      description: 'Chill tracks',
      songs: [],
    })
    playlistService.updatePlaylist.mockResolvedValue({
      _id: 'pl-1',
      name: 'Deep Coding Vibes',
      description: 'Updated',
      songs: [],
    })
    playlistService.deletePlaylist.mockResolvedValue({ id: 'pl-1' })

    renderWithProviders('/playlists')

    expect(await screen.findByText(/no playlists created yet/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /create playlist/i }))
    const createDialog = screen.getByRole('dialog')
    await user.type(within(createDialog).getByLabelText(/playlist name/i), 'Coding Vibes')
    await user.click(within(createDialog).getByRole('button', { name: /^create playlist$/i }))

    expect(await screen.findByText('Coding Vibes')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /edit coding vibes/i }))
    const editDialog = screen.getByRole('dialog')
    const nameInput = within(editDialog).getByLabelText(/playlist name/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Deep Coding Vibes')
    await user.click(within(editDialog).getByRole('button', { name: /save changes/i }))

    expect(await screen.findByText('Deep Coding Vibes')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /delete deep coding vibes/i }))
    const deleteDialog = screen.getByRole('dialog')
    await user.click(within(deleteDialog).getByRole('button', { name: /^delete playlist$/i }))

    await waitFor(() => {
      expect(screen.queryByText('Deep Coding Vibes')).not.toBeInTheDocument()
    })
  })

  it('plays, pauses, skips between local and Jamendo tracks, likes external track, and handles audio errors', async () => {
    const user = userEvent.setup()
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-jwt')
    authService.getCurrentUserRequest.mockResolvedValue({
      id: 'u1',
      name: 'Alex',
      email: 'alex@melody.test',
      likedSongs: [],
      likedTrackKeys: [],
    })
    userService.likeSong.mockResolvedValue({
      likedSongs: [{ ...JAMENDO_TRACK, _id: 'saved-ext-1' }],
      likedSongIds: ['saved-ext-1'],
      likedTrackKeys: ['saved-ext-1', 'jamendo:12345'],
    })

    const trackList = [LOCAL_TRACK, JAMENDO_TRACK]

    render(
      <MemoryRouter>
        <AuthProvider>
          <PlayerProvider>
            {trackList.map((song) => (
              <SongCard key={song.id} song={song} trackList={trackList} />
            ))}
            <MusicPlayer />
          </PlayerProvider>
        </AuthProvider>
      </MemoryRouter>,
    )

    await waitFor(() => expect(authService.getCurrentUserRequest).toHaveBeenCalled())

    await user.click(screen.getByRole('button', { name: /play midnight pulse/i }))
    expect(await screen.findByRole('button', { name: /^pause$/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /next track/i }))
    const playerRegion = screen.getByRole('region', { name: /music player/i })
    expect(playerRegion).toHaveTextContent('Solar Winds')
    expect(latestAudioInstance.src).toContain('prod-1.storage.jamendo.com/track.mp3')

    act(() => {
      latestAudioInstance.emit('error')
    })
    expect(await screen.findByText(/audio stream unavailable or expired/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^like solar winds/i }))
    await waitFor(() => {
      expect(userService.likeSong).toHaveBeenCalledWith(JAMENDO_TRACK)
    })
  })
})
