import Notification from '../models/Notification.js';
import { emitToUser } from '../sockets/index.js';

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
