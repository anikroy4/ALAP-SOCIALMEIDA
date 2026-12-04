import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { emitToUser } from '../sockets/index.js';

const TYPE_TO_SETTING = {
  post_reaction: 'reactions',
  story_react: 'reactions',
  post_comment: 'comments',
  comment_reply: 'comments',
  friend_request: 'friendRequests',
  friend_accept: 'friendRequests',
  new_follower: 'followers',
  mention: 'mentions',
  event_rsvp: 'events',
};

export async function createNotification({
  recipient,
  actor,
  type,
  post = null,
  group = null,
  event = null,
  meta = '',
}) {
  if (!recipient || !actor) return null;
  if (recipient.toString() === actor.toString()) return null;

  try {
    // Respect recipient's granular notification settings and block list
    const prefKey = TYPE_TO_SETTING[type];
    const targetUser = await User.findById(recipient)
      .select('notificationSettings blockedUsers')
      .lean();
    if (!targetUser) return null;
    if (targetUser.blockedUsers?.some((id) => id.toString() === actor.toString())) {
      return null;
    }
    if (prefKey && targetUser.notificationSettings?.[prefKey] === false) {
      return null;
    }

    const doc = await Notification.create({
      recipient,
      actor,
      type,
      post,
      group,
      event,
      meta,
    });

    const populated = await Notification.findById(doc._id)
      .populate('actor', 'name username avatar')
      .populate('post', 'content media')
      .populate('group', 'name slug')
      .populate('event', 'title startsAt');

    emitToUser(recipient, 'notification:new', populated);
    return populated;
  } catch (err) {
    console.error('[Notify] Failed to create notification:', err.message);
    return null;
  }
}
