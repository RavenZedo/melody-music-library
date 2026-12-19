import { isNonEmptyString, isValidEmail } from './common.js'

export function validateRegister(req) {
  const errors = []
  const { name, email, password } = req.body || {}

  if (!isNonEmptyString(name) || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long')
  } else if (name.trim().length > 60) {
    errors.push('Name cannot exceed 60 characters')
  }

  if (!isValidEmail(email)) {
    errors.push('Please provide a valid email address')
  }

  if (typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters long')
  } else if (password.length > 128) {
    errors.push('Password cannot exceed 128 characters')
  }

  return errors
}

export function validateLogin(req) {
  const errors = []
  const { email, password } = req.body || {}

  if (!isValidEmail(email)) {
    errors.push('Please provide a valid email address')
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.push('Password is required')
  }

  return errors
}
