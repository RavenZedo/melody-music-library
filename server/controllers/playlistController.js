import {
  addSongToPlaylist as addSongService,
  createPlaylist as createPlaylistService,
  deletePlaylist as deletePlaylistService,
  getPlaylistById as getPlaylistByIdService,
  getUserPlaylists as getUserPlaylistsService,
  removeSongFromPlaylist as removeSongService,
  updatePlaylist as updatePlaylistService,
} from '../services/playlistService.js'

export async function createPlaylist(req, res, next) {
  try {
    const playlist = await createPlaylistService(req.user._id, req.body)
    res.status(201).json({
      success: true,
      message: 'Playlist created successfully',
      data: { playlist },
    })
  } catch (err) {
    next(err)
  }
}

export async function getMyPlaylists(req, res, next) {
  try {
    const playlists = await getUserPlaylistsService(req.user._id)
    res.status(200).json({
      success: true,
      data: { playlists },
    })
  } catch (err) {
    next(err)
  }
}

export async function getPlaylistById(req, res, next) {
  try {
    const playlist = await getPlaylistByIdService(req.params.id, req.user._id)
    res.status(200).json({
      success: true,
      data: { playlist },
    })
  } catch (err) {
    next(err)
  }
}

export async function updatePlaylist(req, res, next) {
  try {
    const playlist = await updatePlaylistService(req.params.id, req.user._id, req.body)
    res.status(200).json({
      success: true,
      message: 'Playlist updated successfully',
      data: { playlist },
    })
  } catch (err) {
    next(err)
  }
}

export async function deletePlaylist(req, res, next) {
  try {
    const deleted = await deletePlaylistService(req.params.id, req.user._id)
    res.status(200).json({
      success: true,
      message: 'Playlist deleted successfully',
      data: deleted,
    })
  } catch (err) {
    next(err)
  }
}

export async function addSongToPlaylist(req, res, next) {
  try {
    const playlist = await addSongService(req.params.id, req.user._id, {
      songId: req.body.songId,
      track: req.body.track,
    })
    res.status(200).json({
      success: true,
      message: 'Song added to playlist',
      data: { playlist },
    })
  } catch (err) {
    next(err)
  }
}

export async function removeSongFromPlaylist(req, res, next) {
  try {
    const playlist = await removeSongService(req.params.id, req.user._id, req.params.songId)
    res.status(200).json({
      success: true,
      message: 'Song removed from playlist',
      data: { playlist },
    })
  } catch (err) {
    next(err)
  }
}
