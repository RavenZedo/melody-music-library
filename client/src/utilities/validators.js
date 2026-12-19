const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateLoginForm({ email, password }) {
  const errors = {}

  if (!email.trim()) {
    errors.email = 'Email address is required'
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Enter a valid email address'
  }

  if (!password) {
    errors.password = 'Password is required'
  }

  return errors
}

export function validateRegisterForm({ name, email, password, confirmPassword }) {
  const errors = {}

  if (!name.trim()) {
    errors.name = 'Full name is required'
  } else if (name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters'
  } else if (name.trim().length > 60) {
    errors.name = 'Name cannot exceed 60 characters'
  }

  if (!email.trim()) {
    errors.email = 'Email address is required'
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Enter a valid email address'
  }

  if (!password) {
    errors.password = 'Password is required'
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters'
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match'
  }

  return errors
}

export function validatePlaylistForm({ name, description }) {
  const errors = {}

  if (!name.trim()) {
    errors.name = 'Playlist name is required'
  } else if (name.trim().length > 80) {
    errors.name = 'Playlist name cannot exceed 80 characters'
  }

  if (description && description.trim().length > 300) {
    errors.description = 'Description cannot exceed 300 characters'
  }

  return errors
}
