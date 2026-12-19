import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import {
  AUTH_EXPIRED_EVENT,
  TOKEN_STORAGE_KEY,
  getApiErrorMessage,
} from '../services/api'
import {
  getCurrentUserRequest,
  loginRequest,
  registerRequest,
} from '../services/authService'
import {
  likeSong as likeSongRequest,
  unlikeSong as unlikeSongRequest,
} from '../services/userService'
import { getTrackKeys, isTrackPlayable } from '../utilities/trackKey'
import { AuthContext } from './contexts'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)))

  const syncLikedState = useCallback((likedSongIds, likedTrackKeys = null) => {
    setUser((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        likedSongs: likedSongIds,
        likedTrackKeys: likedTrackKeys || likedSongIds,
      }
    })
  }, [])

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY)
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const currentUser = await getCurrentUserRequest()
      setUser(currentUser)
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY)
    if (!token) return undefined

    let active = true
    getCurrentUserRequest()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY)
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleExpired = () => {
      setUser(null)
      toast.error('Your session has expired. Please log in again.')
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired)
  }, [])

  const login = useCallback(async (credentials) => {
    const result = await loginRequest(credentials)
    localStorage.setItem(TOKEN_STORAGE_KEY, result.token)
    setUser(result.user)
    return result.user
  }, [])

  const register = useCallback(async (payload) => {
    const result = await registerRequest(payload)
    localStorage.setItem(TOKEN_STORAGE_KEY, result.token)
    setUser(result.user)
    return result.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setUser(null)
    toast.success('Signed out')
  }, [])

  const likedSongIds = useMemo(() => {
    const combined = [
      ...(user?.likedSongs || []),
      ...(user?.likedTrackKeys || []),
    ].map((id) => String(id))
    return new Set(combined)
  }, [user?.likedSongs, user?.likedTrackKeys])

  const isSongLiked = useCallback(
    (songOrId) => {
      const keys = getTrackKeys(songOrId)
      return keys.some((key) => likedSongIds.has(key))
    },
    [likedSongIds],
  )

  const toggleLikeSong = useCallback(
    async (song) => {
      if (!user) {
        toast.error('Please sign in to save liked songs')
        return false
      }

      if (!isTrackPlayable(song)) {
        toast.error('Only playable tracks can be saved to Liked Songs')
        return false
      }

      const keys = getTrackKeys(song)
      const currentlyLiked = keys.some((key) => likedSongIds.has(key))
      const previousSongs = user.likedSongs || []
      const previousKeys = user.likedTrackKeys || previousSongs

      const nextSongs = currentlyLiked
        ? previousSongs.filter((id) => !keys.includes(String(id)))
        : [...previousSongs, ...(song._id ? [song._id] : [])]
      const nextKeys = currentlyLiked
        ? previousKeys.filter((key) => !keys.includes(String(key)))
        : [...previousKeys, ...keys]
      syncLikedState(nextSongs, nextKeys)

      try {
        const result = currentlyLiked
          ? await unlikeSongRequest(song)
          : await likeSongRequest(song)
        syncLikedState(
          result.likedSongIds,
          result.likedTrackKeys || result.likedSongIds,
        )
        toast.success(
          currentlyLiked
            ? `Removed "${song.title}" from Liked Songs`
            : `Saved "${song.title}" to Liked Songs`,
        )
        return true
      } catch (err) {
        syncLikedState(previousSongs, previousKeys)
        toast.error(getApiErrorMessage(err, 'Could not update Liked Songs'))
        return false
      }
    },
    [likedSongIds, syncLikedState, user],
  )

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      likedSongIds,
      isSongLiked,
      login,
      register,
      logout,
      refreshUser,
      toggleLikeSong,
      syncLikedIds: syncLikedState,
    }),
    [
      user,
      loading,
      likedSongIds,
      isSongLiked,
      login,
      register,
      logout,
      refreshUser,
      toggleLikeSong,
      syncLikedState,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
