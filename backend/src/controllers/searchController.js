import Group from '../models/Group.js';
import Listing from '../models/Listing.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { populatePost } from './postController.js';

export async function globalSearch(req, res) {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({ users: [], posts: [], groups: [], listings: [] });
  }

  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const me = req.user;

  const [users, posts, groups, listings] = await Promise.all([
    User.find({
      $or: [{ name: regex }, { username: regex }, { bio: regex }, { location: regex }],
    })
      .select('name username avatar bio location work isVerified')
      .limit(12),
    populatePost(
      Post.find({
        $and: [
          {
            $or: [
              { author: me._id },
              { privacy: 'public' },
              { privacy: 'friends', author: { $in: me.friends || [] } },
            ],
          },
          { $or: [{ content: regex }, { location: regex }, { feeling: regex }] },
        ],
      })
        .sort({ createdAt: -1 })
        .limit(12)
    ),
    Group.find({ $or: [{ name: regex }, { description: regex }, { category: regex }] })
      .populate('creator', 'name username avatar')
      .limit(10),
    Listing.find({ $or: [{ title: regex }, { description: regex }, { category: regex }] })
      .populate('seller', 'name username avatar')
      .limit(10),
  ]);

  res.json({ users, posts, groups, listings });
}

export async function quickSearch(req, res) {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({ users: [], groups: [], hashtags: [] });
  }

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, 'i');
  const tagRegex = new RegExp(`^${escaped.replace(/^#/, '')}`, 'i');

  const [users, groups, tagRows] = await Promise.all([
    User.find({ $or: [{ name: regex }, { username: regex }] })
      .sort({ lastActiveAt: -1 })
      .select('name username avatar isVerified')
      .limit(5)
      .lean(),
    Group.find({ $or: [{ name: regex }, { category: regex }] })
      .select('name slug category members')
      .limit(3)
      .lean(),
    Post.aggregate([
      { $match: { privacy: 'public', hashtags: tagRegex } },
      { $unwind: '$hashtags' },
      { $match: { hashtags: tagRegex } },
      { $group: { _id: '$hashtags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 4 },
    ]),
  ]);

  res.json({
    users,
    groups: groups.map((g) => ({
      _id: g._id,
      name: g.name,
      slug: g.slug,
      category: g.category,
      membersCount: g.members?.length || 0,
    })),
    hashtags: tagRows.map((t) => ({ tag: t._id, count: t.count })),
  });
}
