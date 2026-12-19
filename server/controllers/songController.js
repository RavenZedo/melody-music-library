import {
  getGenres as getGenresService,
  getSongById as getSongByIdService,
  listSongs as listSongsService,
} from '../services/songService.js'

export async function getSongs(req, res, next) {
  try {
    const result = await listSongsService(req.query)
    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    next(err)
  }
}

export async function getSongGenres(_req, res, next) {
  try {
    const genres = await getGenresService()
    res.status(200).json({
      success: true,
      data: { genres },
    })
  } catch (err) {
    next(err)
  }
}

export async function getSongById(req, res, next) {
  try {
    const song = await getSongByIdService(req.params.id)
    res.status(200).json({
      success: true,
      data: { song },
    })
  } catch (err) {
    next(err)
  }
}
