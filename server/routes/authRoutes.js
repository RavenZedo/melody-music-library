import { Router } from 'express'
import { getMe, login, register } from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/dbReadyMiddleware.js'
import { validateRequest } from '../middleware/validateMiddleware.js'
import { validateLogin, validateRegister } from '../validators/authValidator.js'

const router = Router()

router.use(requireDatabase)

router.post('/register', validateRequest(validateRegister), register)
router.post('/login', validateRequest(validateLogin), login)
router.get('/me', protect, getMe)

export default router
