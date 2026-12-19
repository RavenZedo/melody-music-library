const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value.trim())
}

export function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim())
}

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}
