import { Router } from 'express'
import {
  getMusicGenres,
  getMusicRecommendations,
  getMusicTrack,
  getTrendingMusic,
  searchMusic,
} from '../controllers/musicController.js'
import { requireDatabase } from '../middleware/dbReadyMiddleware.js'
import { validateRequest } from '../middleware/validateMiddleware.js'
import {
  validateMusicSearchQuery,
  validateMusicTrackParam,
} from '../validators/musicValidator.js'

const router = Router()

router.use(requireDatabase)

router.get('/search', validateRequest(validateMusicSearchQuery), searchMusic)
router.get('/genres', getMusicGenres)
router.get('/trending', validateRequest(validateMusicSearchQuery), getTrendingMusic)
router.get('/recommendations', validateRequest(validateMusicSearchQuery), getMusicRecommendations)
router.get('/track/:id', validateRequest(validateMusicTrackParam), getMusicTrack)

export default router
