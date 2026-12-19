import { Router } from 'express'
import {
  getSongById,
  getSongGenres,
  getSongs,
} from '../controllers/songController.js'
import { requireDatabase } from '../middleware/dbReadyMiddleware.js'
import { validateRequest } from '../middleware/validateMiddleware.js'
import {
  validateSongIdParam,
  validateSongQuery,
} from '../validators/songValidator.js'

const router = Router()

router.use(requireDatabase)

router.get('/', validateRequest(validateSongQuery), getSongs)
router.get('/search', validateRequest(validateSongQuery), getSongs)
router.get('/genres', getSongGenres)
router.get('/:id', validateRequest(validateSongIdParam), getSongById)

export default router
