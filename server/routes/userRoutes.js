import { Router } from 'express'
import {
  getDashboardStats,
  getLikedSongs,
  getListeningHistory,
  likeSong,
  recordPlayback,
  unlikeExternalSong,
  unlikeSong,
} from '../controllers/userController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/dbReadyMiddleware.js'
import { validateRequest } from '../middleware/validateMiddleware.js'
import {
  validateExternalTrackParams,
  validateLikeBody,
  validateRecordPlayback,
  validateUserSongIdParam,
} from '../validators/userValidator.js'

const router = Router()

router.use(requireDatabase)
router.use(protect)

router.get('/liked-songs', getLikedSongs)
router.post('/liked-songs', validateRequest(validateLikeBody), likeSong)
router.post('/liked-songs/:songId', validateRequest(validateUserSongIdParam), likeSong)
router.delete(
  '/liked-songs/external/:provider/:externalId',
  validateRequest(validateExternalTrackParams),
  unlikeExternalSong,
)
router.delete('/liked-songs/:songId', validateRequest(validateUserSongIdParam), unlikeSong)

router.get('/history', getListeningHistory)
router.post('/history', validateRequest(validateRecordPlayback), recordPlayback)

router.get('/dashboard', getDashboardStats)

export default router
