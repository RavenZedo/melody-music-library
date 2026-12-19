import mongoose from 'mongoose'

const songSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ['local', 'jamendo', 'musicbrainz'],
      default: 'local',
      index: true,
    },
    externalId: {
      type: String,
      trim: true,
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Song title is required'],
      trim: true,
      maxlength: [160, 'Song title cannot exceed 160 characters'],
    },
    artist: {
      type: String,
      required: [true, 'Artist name is required'],
      trim: true,
      maxlength: [120, 'Artist name cannot exceed 120 characters'],
    },
    album: {
      type: String,
      trim: true,
      maxlength: [160, 'Album name cannot exceed 160 characters'],
      default: 'Singles',
    },
    genre: {
      type: String,
      trim: true,
      maxlength: [60, 'Genre cannot exceed 60 characters'],
      default: 'Independent',
    },
    coverImage: {
      type: String,
      trim: true,
      default: null,
    },
    audioUrl: {
      type: String,
      trim: true,
      default: null,
    },
    duration: {
      type: Number,
      min: [0, 'Duration cannot be negative'],
      default: 0,
    },
    playable: {
      type: Boolean,
      default: true,
    },
    licenseUrl: {
      type: String,
      trim: true,
      default: null,
    },
    shareUrl: {
      type: String,
      trim: true,
      default: null,
    },
    releaseDate: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v
        return ret
      },
    },
  },
)

songSchema.index({ title: 'text', artist: 'text', album: 'text', genre: 'text' })
songSchema.index({ genre: 1, createdAt: -1 })
songSchema.index(
  { provider: 1, externalId: 1 },
  {
    unique: true,
    partialFilterExpression: { externalId: { $type: 'string' } },
  },
)
songSchema.index(
  { title: 1, artist: 1, provider: 1 },
  {
    unique: true,
    partialFilterExpression: { provider: 'local' },
  },
)

const Song = mongoose.models.Song || mongoose.model('Song', songSchema)

export default Song
