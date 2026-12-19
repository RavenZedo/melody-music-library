import {
  getDashboardStats as getDashboardStatsService,
  getLikedSongs as getLikedSongsService,
  getListeningHistory as getListeningHistoryService,
  likeSong as likeSongService,
  recordPlayback as recordPlaybackService,
  unlikeExternalSong as unlikeExternalSongService,
  unlikeSong as unlikeSongService,
} from '../services/userService.js'

export async function getLikedSongs(req, res, next) {
  try {
    const data = await getLikedSongsService(req.user._id)
    res.status(200).json({
      success: true,
      data,
    })
  } catch (err) {
    next(err)
  }
}

export async function likeSong(req, res, next) {
  try {
    const songPayload = req.params.songId
      ? { songId: req.params.songId }
      : { songId: req.body?.songId, track: req.body?.track }
    const data = await likeSongService(req.user._id, songPayload)
    res.status(200).json({
      success: true,
      message: 'Song added to Liked Songs',
      data,
    })
  } catch (err) {
    next(err)
  }
}

export async function unlikeSong(req, res, next) {
  try {
    const data = await unlikeSongService(req.user._id, req.params.songId)
    res.status(200).json({
      success: true,
      message: 'Song removed from Liked Songs',
      data,
    })
  } catch (err) {
    next(err)
  }
}

export async function unlikeExternalSong(req, res, next) {
  try {
    const data = await unlikeExternalSongService(
      req.user._id,
      req.params.provider,
      req.params.externalId,
    )
    res.status(200).json({
      success: true,
      message: 'Song removed from Liked Songs',
      data,
    })
  } catch (err) {
    next(err)
  }
}

export async function getListeningHistory(req, res, next) {
  try {
    const history = await getListeningHistoryService(req.user._id, req.query.limit)
    res.status(200).json({
      success: true,
      data: { history },
    })
  } catch (err) {
    next(err)
  }
}

export async function recordPlayback(req, res, next) {
  try {
    const entry = await recordPlaybackService(req.user._id, {
      songId: req.body.songId,
      track: req.body.track,
    })
    res.status(201).json({
      success: true,
      data: { entry },
    })
  } catch (err) {
    next(err)
  }
}

export async function getDashboardStats(req, res, next) {
  try {
    const dashboard = await getDashboardStatsService(req.user._id)
    res.status(200).json({
      success: true,
      data: dashboard,
    })
  } catch (err) {
    next(err)
  }
}
