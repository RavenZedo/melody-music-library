import { AppError } from './AppError.js'

export function validateRequest(validator) {
  return (req, _res, next) => {
    const errors = validator(req)
    if (errors.length > 0) {
      return next(new AppError(errors[0], 400, errors))
    }
    return next()
  }
}
