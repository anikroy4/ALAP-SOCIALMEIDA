import Notification from '../models/Notification.js';

export async function getNotifications(req, res) {
  const notifications = await Notification.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .limit(40)
    .populate('actor', 'name username avatar')
    .populate('post', 'content media')
    .populate('group', 'name slug')
    .populate('event', 'title startsAt');

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    read: false,
  });

  res.json({ notifications, unreadCount });
}

export async function markNotificationRead(req, res) {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { read: true },
    { new: true }
  );
  if (!notif) return res.status(404).json({ message: 'Notification not found' });
  res.json({ notification: notif });
}

export async function markAllRead(req, res) {
  await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
  res.json({ message: 'All notifications marked as read' });
}

export async function deleteNotification(req, res) {
  await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
  res.json({ message: 'Notification removed', id: req.params.id });
}
