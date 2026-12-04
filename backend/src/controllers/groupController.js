import crypto from 'crypto';
import mongoose from 'mongoose';
import { toPublicUploadUrl } from '../middleware/upload.js';
import Group from '../models/Group.js';
import Post from '../models/Post.js';
import { cached, invalidateCache } from '../utils/cache.js';
import { createNotification } from '../utils/notify.js';
import { populatePost } from './postController.js';

function slugify(text) {
  return (
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'group'
  );
}

export async function getGroupCategories(_req, res) {
  const categories = await cached('groups:categories', 60000, async () => {
    const list = await Group.distinct('category');
    return list.filter(Boolean).sort();
  });
  res.json({ categories });
}

export async function getGroups(req, res) {
  const { q = '', category = '' } = req.query;
  const filter = {};
  if (q.trim()) {
    filter.$or = [
      { name: new RegExp(q.trim(), 'i') },
      { description: new RegExp(q.trim(), 'i') },
    ];
  }
  if (category && category !== 'All') {
    filter.category = category;
  }

  const groups = await Group.find(filter)
    .sort({ createdAt: -1 })
    .populate('creator', 'name username avatar')
    .limit(40);

  res.json({ groups });
}

export async function createGroup(req, res) {
  const { name, description = '', category = 'Community', privacy = 'public' } = req.body;
  if (!name?.trim()) {
    return res.status(400).json({ message: 'Group name is required' });
  }

  let slug = slugify(name);
  if (await Group.exists({ slug })) {
    slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
  }

  const coverPhoto = req.file
    ? toPublicUploadUrl(req.file)
    : 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80';

  const group = await Group.create({
    name: name.trim(),
    slug,
    description: description.trim(),
    category: category.trim() || 'Community',
    privacy: privacy === 'private' ? 'private' : 'public',
    coverPhoto,
    creator: req.user._id,
    admins: [req.user._id],
    members: [req.user._id],
  });

  invalidateCache('groups:categories');
  invalidateCache('stats:');
  const populated = await Group.findById(group._id).populate('creator', 'name username avatar');
  res.status(201).json({ group: populated });
}

export async function getGroupDetail(req, res) {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const group = await Group.findOne(query)
    .populate('creator', 'name username avatar')
    .populate('members', 'name username avatar bio');

  if (!group) return res.status(404).json({ message: 'Group not found' });

  const posts = await populatePost(
    Post.find({ group: group._id }).sort({ createdAt: -1 }).limit(30)
  );

  res.json({ group, posts });
}

export async function toggleGroupMembership(req, res) {
  const group = await Group.findById(req.params.id);
  if (!group) return res.status(404).json({ message: 'Group not found' });

  const uid = req.user._id.toString();
  const isMember = group.members.some((id) => id.toString() === uid);

  if (isMember) {
    if (group.creator.toString() === uid && group.members.length === 1) {
      return res.status(400).json({ message: 'Delete the group instead of leaving as the last member' });
    }
    group.members = group.members.filter((id) => id.toString() !== uid);
  } else {
    group.members.push(req.user._id);
    await createNotification({
      recipient: group.creator,
      actor: req.user._id,
      type: 'group_join',
      group: group._id,
    });
  }

  await group.save();
  const populated = await Group.findById(group._id)
    .populate('creator', 'name username avatar')
    .populate('members', 'name username avatar bio');

  res.json({ joined: !isMember, group: populated });
}

export async function deleteGroup(req, res) {
  const group = await Group.findById(req.params.id);
  if (!group) return res.status(404).json({ message: 'Group not found' });
  if (group.creator.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Only the group creator can delete this group' });
  }
  await group.deleteOne();
  res.json({ message: 'Group deleted', groupId: req.params.id });
}
