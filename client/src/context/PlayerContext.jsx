import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import toast from 'react-hot-toast'
import { recordPlayback } from '../services/userService'
import { resolveMediaUrl } from '../utilities/mediaUrl'
import { getTrackKey, isTrackPlayable } from '../utilities/trackKey'
import { AuthContext, PlayerContext } from './contexts'

const VOLUME_STORAGE_KEY = 'melody_player_volume'

function getInitialVolume() {
  const saved = Number.parseFloat(localStorage.getItem(VOLUME_STORAGE_KEY))
  if (Number.isFinite(saved) && saved >= 0 && saved <= 1) {
    return saved
  }
  return 0.8
}

export function PlayerProvider({ children }) {
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.isAuthenticated)

  const audioRef = useRef(null)
  const queueRef = useRef([])
  const currentIndexRef = useRef(-1)
  const shuffleRef = useRef(false)
  const repeatModeRef = useRef('off')
  const lastRecordedKeyRef = useRef('')

  const [queue, setQueue] = useState([])
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isBuffering, setIsBuffering] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolumeState] = useState(getInitialVolume)
  const [isMuted, setIsMuted] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [repeatMode, setRepeatMode] = useState('off') // 'off' | 'all' | 'one'
  const [audioError, setAudioError] = useState(null)
  const [isQueueOpen, setIsQueueOpen] = useState(false)

  const currentSong = currentIndex >= 0 ? queue[currentIndex] || null : null

  useEffect(() => {
    queueRef.current = queue
  }, [queue])

  useEffect(() => {
    currentIndexRef.current = currentIndex
  }, [currentIndex])

  useEffect(() => {
    shuffleRef.current = shuffle
  }, [shuffle])

  useEffect(() => {
    repeatModeRef.current = repeatMode
  }, [repeatMode])

  const logSongPlay = useCallback(
    (song) => {
      if (!isAuthenticated || !isTrackPlayable(song)) return
      const trackKey = getTrackKey(song)
      if (!trackKey) return
      const dedupeKey = `${trackKey}-${Math.floor(Date.now() / 4000)}`
      if (lastRecordedKeyRef.current === dedupeKey) return
      lastRecordedKeyRef.current = dedupeKey

      recordPlayback(song).catch(() => {
        // Playback continues even if history logging fails
      })
    },
    [isAuthenticated],
  )

  const startPlaybackAt = useCallback(
    async (song, nextQueue, nextIndex) => {
      const audio = audioRef.current
      if (!audio || !song) return

      if (!isTrackPlayable(song)) {
        setIsPlaying(false)
        toast.error(`Playback is unavailable for "${song.title}"`)
        return
      }

      setQueue(nextQueue)
      setCurrentIndex(nextIndex)
      setAudioError(null)
      setCurrentTime(0)
      setDuration(Number(song.duration) || 0)

      const resolvedUrl = resolveMediaUrl(song.audioUrl)
      if (!resolvedUrl) {
        setIsPlaying(false)
        setAudioError('This track does not have a valid audio stream.')
        toast.error(`Audio unavailable for "${song.title}"`)
        return
      }

      const targetHref = new URL(resolvedUrl, window.location.origin).href
      if (audio.src !== targetHref) {
        audio.src = resolvedUrl
      } else {
        audio.currentTime = 0
      }

      setIsBuffering(true)
      try {
        await audio.play()
        setIsPlaying(true)
        setIsBuffering(false)
        logSongPlay(song)
      } catch (err) {
        setIsBuffering(false)
        setIsPlaying(false)
        if (err?.name === 'NotAllowedError') {
          setAudioError('Click play to start audio playback in your browser.')
        } else {
          setAudioError('Audio stream could not be loaded. Skipping remains available.')
          toast.error(`Could not play "${song.title}". Audio source unavailable.`)
        }
      }
    },
    [logSongPlay],
  )

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.volume = getInitialVolume()
    audioRef.current = audio

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0)
    }

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration)
      }
      setIsBuffering(false)
    }

    const handleWaiting = () => setIsBuffering(true)
    const handleCanPlay = () => setIsBuffering(false)

    const handleError = () => {
      setIsBuffering(false)
      setIsPlaying(false)
      setAudioError('Audio stream unavailable or expired. Try another track.')
    }

    const handleEnded = () => {
      const list = queueRef.current
      const idx = currentIndexRef.current
      if (list.length === 0) {
        setIsPlaying(false)
        return
      }

      if (repeatModeRef.current === 'one') {
        audio.currentTime = 0
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false))
        return
      }

      if (shuffleRef.current && list.length > 1) {
        let randomIdx = idx
        while (randomIdx === idx) {
          randomIdx = Math.floor(Math.random() * list.length)
        }
        startPlaybackAt(list[randomIdx], list, randomIdx)
        return
      }

      if (idx + 1 < list.length) {
        const nextIdx = idx + 1
        startPlaybackAt(list[nextIdx], list, nextIdx)
      } else if (repeatModeRef.current === 'all') {
        startPlaybackAt(list[0], list, 0)
      } else {
        setIsPlaying(false)
        setCurrentTime(0)
      }
    }

    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('waiting', handleWaiting)
    audio.addEventListener('canplay', handleCanPlay)
    audio.addEventListener('error', handleError)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.pause()
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('waiting', handleWaiting)
      audio.removeEventListener('canplay', handleCanPlay)
      audio.removeEventListener('error', handleError)
      audio.removeEventListener('ended', handleEnded)
      audio.src = ''
    }
  }, [startPlaybackAt])

  const playSong = useCallback(
    (song, trackList = null) => {
      if (!song) return
      if (!isTrackPlayable(song)) {
        toast.error('Playback is unavailable for this track')
        return
      }

      const targetKey = getTrackKey(song)
      const isSameSong = currentSong && getTrackKey(currentSong) === targetKey

      if (isSameSong && !trackList) {
        const audio = audioRef.current
        if (!audio) return
        if (audio.paused) {
          audio
            .play()
            .then(() => {
              setIsPlaying(true)
              setAudioError(null)
            })
            .catch(() => {
              setAudioError('Audio source unavailable.')
            })
        } else {
          audio.pause()
          setIsPlaying(false)
        }
        return
      }

      if (Array.isArray(trackList) && trackList.length > 0) {
        const playableList = trackList.filter(isTrackPlayable)
        if (playableList.length === 0) {
          toast.error('No playable tracks available in this list')
          return
        }
        const foundIdx = playableList.findIndex((item) => getTrackKey(item) === targetKey)
        const nextIdx = foundIdx >= 0 ? foundIdx : 0
        startPlaybackAt(playableList[nextIdx], playableList, nextIdx)
        return
      }

      const existingIdx = queueRef.current.findIndex((item) => getTrackKey(item) === targetKey)
      if (existingIdx >= 0) {
        startPlaybackAt(queueRef.current[existingIdx], queueRef.current, existingIdx)
      } else {
        const nextQueue = [...queueRef.current, song]
        startPlaybackAt(song, nextQueue, nextQueue.length - 1)
      }
    },
    [currentSong, startPlaybackAt],
  )

  const playQueue = useCallback(
    (songs, startIndex = 0) => {
      if (!Array.isArray(songs) || songs.length === 0) return
      const playableList = songs.filter(isTrackPlayable)
      if (playableList.length === 0) {
        toast.error('None of these tracks have a playable audio stream')
        return
      }
      const safeIndex = Math.max(0, Math.min(startIndex, playableList.length - 1))
      startPlaybackAt(playableList[safeIndex], playableList, safeIndex)
    },
    [startPlaybackAt],
  )

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current
    if (!audio || !currentSong) return

    if (!audio.paused) {
      audio.pause()
      setIsPlaying(false)
      return
    }

    try {
      setAudioError(null)
      if (!audio.src) {
        await startPlaybackAt(currentSong, queueRef.current, currentIndexRef.current)
        return
      }
      await audio.play()
      setIsPlaying(true)
    } catch {
      setIsPlaying(false)
      setAudioError('Audio source could not be played.')
      toast.error(`Unable to play "${currentSong.title}"`)
    }
  }, [currentSong, startPlaybackAt])

  const playNext = useCallback(() => {
    const list = queueRef.current
    if (list.length === 0) return
    if (shuffleRef.current && list.length > 1) {
      let randomIdx = currentIndexRef.current
      while (randomIdx === currentIndexRef.current) {
        randomIdx = Math.floor(Math.random() * list.length)
      }
      startPlaybackAt(list[randomIdx], list, randomIdx)
      return
    }
    const nextIndex = (currentIndexRef.current + 1) % list.length
    startPlaybackAt(list[nextIndex], list, nextIndex)
  }, [startPlaybackAt])

  const playPrevious = useCallback(() => {
    const audio = audioRef.current
    const list = queueRef.current
    if (list.length === 0) return

    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0
      setCurrentTime(0)
      return
    }

    const prevIndex =
      currentIndexRef.current > 0 ? currentIndexRef.current - 1 : list.length - 1
    startPlaybackAt(list[prevIndex], list, prevIndex)
  }, [startPlaybackAt])

  const seek = useCallback(
    (nextTime) => {
      const audio = audioRef.current
      if (!audio) return
      const clamped = Math.max(0, Math.min(Number(nextTime) || 0, audio.duration || duration || 0))
      audio.currentTime = clamped
      setCurrentTime(clamped)
    },
    [duration],
  )

  const setVolume = useCallback((nextVolume) => {
    const clamped = Math.max(0, Math.min(1, Number(nextVolume)))
    const audio = audioRef.current
    if (audio) {
      audio.volume = clamped
      audio.muted = clamped === 0
    }
    setVolumeState(clamped)
    setIsMuted(clamped === 0)
    localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped))
  }, [])

  const toggleMute = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    const nextMuted = !isMuted
    audio.muted = nextMuted
    setIsMuted(nextMuted)
    if (!nextMuted && volume === 0) {
      audio.volume = 0.7
      setVolumeState(0.7)
    }
  }, [isMuted, volume])

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev)
  }, [])

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      if (prev === 'off') return 'all'
      if (prev === 'all') return 'one'
      return 'off'
    })
  }, [])

  const addToQueue = useCallback(
    (song) => {
      if (!song) return
      if (!isTrackPlayable(song)) {
        toast.error('Cannot queue a track without a playable audio stream')
        return
      }
      if (queueRef.current.length === 0) {
        startPlaybackAt(song, [song], 0)
        toast.success(`Playing "${song.title}"`)
        return
      }
      const targetKey = getTrackKey(song)
      const alreadyQueued = queueRef.current.some((item) => getTrackKey(item) === targetKey)
      if (alreadyQueued) {
        toast(`"${song.title}" is already in your queue`)
        return
      }
      setQueue((prev) => [...prev, song])
      toast.success(`Added "${song.title}" to queue`)
    },
    [startPlaybackAt],
  )

  const removeFromQueue = useCallback(
    (indexToRemove) => {
      setQueue((prev) => {
        if (indexToRemove < 0 || indexToRemove >= prev.length) return prev
        const nextQueue = prev.filter((_, idx) => idx !== indexToRemove)

        if (nextQueue.length === 0) {
          const audio = audioRef.current
          if (audio) {
            audio.pause()
            audio.src = ''
          }
          setCurrentIndex(-1)
          setIsPlaying(false)
          setCurrentTime(0)
          setDuration(0)
          setAudioError(null)
        } else if (indexToRemove < currentIndexRef.current) {
          setCurrentIndex((idx) => Math.max(0, idx - 1))
        } else if (indexToRemove === currentIndexRef.current) {
          const nextIdx = Math.min(indexToRemove, nextQueue.length - 1)
          setTimeout(() => startPlaybackAt(nextQueue[nextIdx], nextQueue, nextIdx), 0)
        }
        return nextQueue
      })
    },
    [startPlaybackAt],
  )

  const clearQueue = useCallback(() => {
    const active = currentSong
    if (!active) {
      setQueue([])
      setCurrentIndex(-1)
      return
    }
    setQueue([active])
    setCurrentIndex(0)
    toast.success('Cleared upcoming tracks from queue')
  }, [currentSong])

  const value = useMemo(
    () => ({
      queue,
      currentIndex,
      currentSong,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      audioError,
      isQueueOpen,
      setIsQueueOpen,
      playSong,
      playQueue,
      togglePlay,
      playNext,
      playPrevious,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeatMode,
      addToQueue,
      removeFromQueue,
      clearQueue,
    }),
    [
      queue,
      currentIndex,
      currentSong,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      audioError,
      isQueueOpen,
      playSong,
      playQueue,
      togglePlay,
      playNext,
      playPrevious,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeatMode,
      addToQueue,
      removeFromQueue,
      clearQueue,
    ],
  )

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}
