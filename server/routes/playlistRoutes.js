import { Router } from 'express'
import {
  addSongToPlaylist,
  createPlaylist,
  deletePlaylist,
  getMyPlaylists,
  getPlaylistById,
  removeSongFromPlaylist,
  updatePlaylist,
} from '../controllers/playlistController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/dbReadyMiddleware.js'
import { validateRequest } from '../middleware/validateMiddleware.js'
import {
  validateAddSongToPlaylist,
  validateCreatePlaylist,
  validatePlaylistIdParam,
  validateRemoveSongFromPlaylist,
  validateUpdatePlaylist,
} from '../validators/playlistValidator.js'

const router = Router()

router.use(requireDatabase)
router.use(protect)

router.route('/')
  .get(getMyPlaylists)
  .post(validateRequest(validateCreatePlaylist), createPlaylist)

router.route('/:id')
  .get(validateRequest(validatePlaylistIdParam), getPlaylistById)
  .put(validateRequest(validateUpdatePlaylist), updatePlaylist)
  .delete(validateRequest(validatePlaylistIdParam), deletePlaylist)

router.post(
  '/:id/songs',
  validateRequest(validateAddSongToPlaylist),
  addSongToPlaylist,
)

router.delete(
  '/:id/songs/:songId',
  validateRequest(validateRemoveSongFromPlaylist),
  removeSongFromPlaylist,
)

export default router
