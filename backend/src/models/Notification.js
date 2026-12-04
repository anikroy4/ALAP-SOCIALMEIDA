import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'friend_request',
        'friend_accept',
        'post_reaction',
        'post_comment',
        'comment_reply',
        'post_share',
        'group_join',
        'story_react',
        'mention',
        'event_rsvp',
        'new_follower',
      ],
      required: true,
    },
    post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', default: null },
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    meta: { type: String, default: '' },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
