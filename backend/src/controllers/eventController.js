import { toPublicUploadUrl } from '../middleware/upload.js';
import Event from '../models/Event.js';
import { emitToAll } from '../sockets/index.js';
import { createNotification } from '../utils/notify.js';

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80';

function populateEvent(query) {
  return query
    .populate('host', 'name username avatar isVerified')
    .populate('going', 'name username avatar')
    .populate('interested', 'name username avatar');
}

function notEndedClause(now) {
  return { $or: [{ startsAt: { $gte: now } }, { endsAt: { $gte: now } }] };
}

export async function getEvents(req, res) {
  const { filter = 'upcoming', limit = 30 } = req.query;
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 30));
  const now = new Date();
  const uid = req.user._id;

  let query;
  let sort = { startsAt: 1 };

  switch (filter) {
    case 'past':
      query = { startsAt: { $lt: now }, $or: [{ endsAt: null }, { endsAt: { $lt: now } }] };
      sort = { startsAt: -1 };
      break;
    case 'going':
      query = { $and: [{ going: uid }, notEndedClause(now)] };
      break;
    case 'interested':
      query = { $and: [{ interested: uid }, notEndedClause(now)] };
      break;
    case 'hosting':
      query = { host: uid };
      sort = { startsAt: -1 };
      break;
    default:
      query = notEndedClause(now);
  }

  const events = await populateEvent(Event.find(query).sort(sort).limit(limitNum));
  res.json({ filter, events });
}

export async function getEventById(req, res) {
  const event = await populateEvent(Event.findById(req.params.id));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json({ event });
}

export async function createEvent(req, res) {
  const {
    title,
    description = '',
    startsAt,
    endsAt,
    location = '',
    isOnline,
    category = 'Social',
  } = req.body;

  if (!title?.trim()) {
    return res.status(400).json({ message: 'Event title is required' });
  }

  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) {
    return res.status(400).json({ message: 'A valid start date and time is required' });
  }

  let end = null;
  if (endsAt) {
    end = new Date(endsAt);
    if (Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ message: 'End time must be after the start time' });
    }
  }

  const online = isOnline === true || isOnline === 'true';

  const created = await Event.create({
    title: title.trim(),
    description: description.trim(),
    category: category.trim() || 'Social',
    startsAt: start,
    endsAt: end,
    isOnline: online,
    location: online ? location.trim() || 'Online' : location.trim(),
    coverPhoto: req.file ? toPublicUploadUrl(req.file) : DEFAULT_COVER,
    host: req.user._id,
    going: [req.user._id],
  });

  const event = await populateEvent(Event.findById(created._id));
  emitToAll('event:changed', { eventId: event._id.toString() });
  res.status(201).json({ event });
}

export async function rsvpEvent(req, res) {
  const { status } = req.body;
  if (!['going', 'interested', 'none'].includes(status)) {
    return res.status(400).json({ message: 'Status must be going, interested, or none' });
  }

  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const uid = req.user._id.toString();
  event.going = event.going.filter((id) => id.toString() !== uid);
  event.interested = event.interested.filter((id) => id.toString() !== uid);
  if (status === 'going') event.going.push(req.user._id);
  if (status === 'interested') event.interested.push(req.user._id);
  await event.save();

  if (status !== 'none') {
    await createNotification({
      recipient: event.host,
      actor: req.user._id,
      type: 'event_rsvp',
      event: event._id,
      meta: status,
    });
  }

  const populated = await populateEvent(Event.findById(event._id));
  emitToAll('event:changed', { eventId: event._id.toString() });
  res.json({ event: populated });
}

export async function deleteEvent(req, res) {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (event.host.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Only the host can cancel this event' });
  }
  await event.deleteOne();
  emitToAll('event:changed', { eventId: req.params.id, deleted: true });
  res.json({ message: 'Event cancelled', eventId: req.params.id });
}
