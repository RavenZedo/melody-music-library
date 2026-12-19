import mongoose from 'mongoose'

const listeningHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    song: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Song',
      required: [true, 'Song reference is required'],
    },
    playedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  },
)

listeningHistorySchema.index({ user: 1, playedAt: -1 })

const ListeningHistory =
  mongoose.models.ListeningHistory ||
  mongoose.model('ListeningHistory', listeningHistorySchema)

export default ListeningHistory
