import mongoose from 'mongoose';

const storySchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mediaUrl: { type: String, default: '' },
    caption: { type: String, trim: true, maxlength: 280, default: '' },
    background: {
      type: String,
      default: 'linear-gradient(135deg, #1e293b 0%, #2563eb 100%)',
    },
    viewers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    reactions: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        emoji: { type: String, required: true },
      },
    ],
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

// MongoDB TTL index automatically purges expired 24h stories at scale
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
storySchema.index({ author: 1, createdAt: -1 });

const Story = mongoose.model('Story', storySchema);
export default Story;
