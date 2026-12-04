import mongoose from 'mongoose';

const reactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['like', 'love', 'care', 'haha', 'wow', 'sad'],
      default: 'like',
    },
  },
  { _id: false, timestamps: true }
);

const replySchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 1500 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    replies: [replySchema],
  },
  { timestamps: true }
);

const pollOptionSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 120 },
  votes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
});

const HASHTAG_RE = /#([\p{L}\p{N}_]{1,50})/gu;
const MENTION_RE = /@([a-z0-9._-]{2,40})/gi;

export function extractHashtags(text = '') {
  return [...new Set(Array.from(text.matchAll(HASHTAG_RE), (m) => m[1].toLowerCase()))].slice(0, 15);
}

export function extractMentionHandles(text = '') {
  return [
    ...new Set(
      Array.from(text.matchAll(MENTION_RE), (m) => m[1].replace(/\.+$/, '').toLowerCase())
    ),
  ]
    .filter(Boolean)
    .slice(0, 15);
}

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, trim: true, maxlength: 5000, default: '' },
    media: [
      {
        url: { type: String, required: true },
        type: { type: String, enum: ['image', 'video'], default: 'image' },
      },
    ],
    feeling: { type: String, maxlength: 60, default: '' },
    location: { type: String, maxlength: 100, default: '' },
    privacy: {
      type: String,
      enum: ['public', 'friends', 'only_me'],
      default: 'public',
    },
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null, index: true },
    sharedPost: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', default: null },
    shareCount: { type: Number, default: 0 },
    hashtags: { type: [String], index: true, default: [] },
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    poll: {
      question: { type: String, maxlength: 200 },
      options: [pollOptionSchema],
    },
    reactions: [reactionSchema],
    comments: [commentSchema],
  },
  { timestamps: true }
);

// Automatically derive #hashtags and @mentions whenever content is created or edited
postSchema.pre('validate', async function extractEntities() {
  if (!this.isNew && !this.isModified('content')) return;
  this.hashtags = extractHashtags(this.content);
  const handles = extractMentionHandles(this.content);
  if (!handles.length) {
    this.mentions = [];
    return;
  }
  const users = await mongoose.model('User').find({ username: { $in: handles } }).select('_id');
  this.mentions = users.map((u) => u._id);
});

postSchema.index({ content: 'text', location: 'text', feeling: 'text' });
postSchema.index({ createdAt: -1 });
postSchema.index({ privacy: 1, createdAt: -1 });
postSchema.index({ author: 1, privacy: 1, createdAt: -1 });
postSchema.index({ group: 1, createdAt: -1 });
postSchema.index({ hashtags: 1, createdAt: -1 });

const Post = mongoose.model('Post', postSchema);
export default Post;
