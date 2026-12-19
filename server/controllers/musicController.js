import {
  getCombinedGenres,
  getRecommendations as getRecommendationsService,
  getTrackByCompositeId,
  getTrending as getTrendingService,
  searchCatalog,
} from '../services/musicProviders/musicProvider.service.js'

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export async function searchMusic(req, res, next) {
  try {
    const result = await searchCatalog({
      q: cleanText(req.query.q),
      title: cleanText(req.query.title),
      artist: cleanText(req.query.artist),
      album: cleanText(req.query.album),
      genre: cleanText(req.query.genre),
      source: cleanText(req.query.source || 'all').toLowerCase(),
      page: req.query.page,
      limit: req.query.limit,
    })

    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    next(err)
  }
}

export async function getMusicTrack(req, res, next) {
  try {
    const track = await getTrackByCompositeId(req.params.id)
    res.status(200).json({
      success: true,
      data: { track },
    })
  } catch (err) {
    next(err)
  }
}

export async function getMusicGenres(_req, res, next) {
  try {
    const genres = await getCombinedGenres()
    res.status(200).json({
      success: true,
      data: { genres },
    })
  } catch (err) {
    next(err)
  }
}

export async function getTrendingMusic(req, res, next) {
  try {
    const result = await getTrendingService({
      genre: cleanText(req.query.genre),
      page: req.query.page,
      limit: req.query.limit,
    })

    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    next(err)
  }
}

export async function getMusicRecommendations(req, res, next) {
  try {
    const result = await getRecommendationsService({
      genre: cleanText(req.query.genre),
      limit: req.query.limit,
    })

    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    next(err)
  }
}
