import { toPublicUploadUrl } from '../middleware/upload.js';
import Story from '../models/Story.js';
import { emitToAll } from '../sockets/index.js';
import { createNotification } from '../utils/notify.js';

export async function getStories(req, res) {
  const now = new Date();
  const stories = await Story.find({ expiresAt: { $gt: now } })
    .sort({ createdAt: -1 })
    .populate('author', 'name username avatar')
    .populate('viewers', 'name username avatar');

  // Group by author, current user first
  const grouped = new Map();
  for (const story of stories) {
    const aid = story.author._id.toString();
    if (!grouped.has(aid)) {
      grouped.set(aid, {
        author: story.author,
        stories: [],
        hasUnviewed: false,
      });
    }
    const bucket = grouped.get(aid);
    bucket.stories.push(story);
    const viewed = story.viewers.some((v) => v._id.toString() === req.user._id.toString());
    if (!viewed) bucket.hasUnviewed = true;
  }

  const list = Array.from(grouped.values()).sort((a, b) => {
    if (a.author._id.toString() === req.user._id.toString()) return -1;
    if (b.author._id.toString() === req.user._id.toString()) return 1;
    return Number(b.hasUnviewed) - Number(a.hasUnviewed);
  });

  res.json({ storyGroups: list });
}

export async function createStory(req, res) {
  const { caption = '', background } = req.body;
  const mediaUrl = req.file ? toPublicUploadUrl(req.file) : '';

  if (!mediaUrl && !caption.trim()) {
    return res.status(400).json({ message: 'Provide an image or text for your story' });
  }

  const story = await Story.create({
    author: req.user._id,
    mediaUrl,
    caption: caption.trim(),
    ...(background ? { background } : {}),
  });

  const populated = await Story.findById(story._id)
    .populate('author', 'name username avatar')
    .populate('viewers', 'name username avatar');

  res.status(201).json({ story: populated });
  emitToAll('story:changed', { storyId: story._id.toString() });
}

export async function viewStory(req, res) {
  const story = await Story.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { viewers: req.user._id } },
    { new: true }
  )
    .populate('author', 'name username avatar')
    .populate('viewers', 'name username avatar');

  if (!story) return res.status(404).json({ message: 'Story not found' });
  res.json({ story });
}

export async function reactStory(req, res) {
  const { emoji = '❤️' } = req.body;
  const story = await Story.findById(req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });

  story.reactions.push({ user: req.user._id, emoji });
  await story.save();

  await createNotification({
    recipient: story.author,
    actor: req.user._id,
    type: 'story_react',
    meta: emoji,
  });

  res.json({ message: 'Reaction sent', story });
}

export async function deleteStory(req, res) {
  const story = await Story.findById(req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });
  if (story.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to delete this story' });
  }
  await story.deleteOne();
  emitToAll('story:changed', { storyId: req.params.id, deleted: true });
  res.json({ message: 'Story deleted', storyId: req.params.id });
}
