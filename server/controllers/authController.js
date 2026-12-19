import {
  getCurrentUser,
  loginUser,
  registerUser,
} from '../services/authService.js'

export async function register(req, res, next) {
  try {
    const result = await registerUser(req.body)
    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: result,
    })
  } catch (err) {
    next(err)
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.body)
    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: result,
    })
  } catch (err) {
    next(err)
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await getCurrentUser(req.user._id)
    res.status(200).json({
      success: true,
      data: { user },
    })
  } catch (err) {
    next(err)
  }
}
