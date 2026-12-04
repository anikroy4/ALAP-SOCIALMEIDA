import { toPublicUploadUrl } from '../middleware/upload.js';
import Group from '../models/Group.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { broadcastPost, emitToAll } from '../sockets/index.js';
import { cached, invalidateCache } from '../utils/cache.js';
import { createNotification } from '../utils/notify.js';

const AUTHOR_SELECT = 'name username avatar isVerified';

export function populatePost(query) {
  return query
    .populate('author', AUTHOR_SELECT)
    .populate('group', 'name slug privacy')
    .populate('reactions.user', 'name username avatar')
    .populate('comments.author', AUTHOR_SELECT)
    .populate('comments.replies.author', AUTHOR_SELECT)
    .populate({
      path: 'sharedPost',
      populate: { path: 'author', select: AUTHOR_SELECT },
    });
}

export function visibilityClause(me) {
  return {
    $or: [
      { author: me._id },
      { privacy: 'public' },
      { privacy: 'friends', author: { $in: me.friends || [] } },
    ],
  };
}

async function respondWithPost(res, postId, { status = 200, event = 'post:updated' } = {}) {
  const populated = await populatePost(Post.findById(postId));
  if (event && populated) {
    broadcastPost(event, populated).catch((err) =>
      console.warn('[Live] broadcast failed:', err.message)
    );
  }
  return res.status(status).json({ post: populated });
}

export async function getFeed(req, res) {
  const { filter = 'all', cursor, limit = 10 } = req.query;
  const limitNum = Math.min(30, Math.max(1, Number(limit) || 10));
  const me = req.user;
  const conditions = [];

  if (filter === 'saved') {
    conditions.push({ _id: { $in: me.savedPosts || [] } });
  } else {
    conditions.push(visibilityClause(me));
    if (me.hiddenPosts?.length) {
      conditions.push({ _id: { $nin: me.hiddenPosts } });
    }
    if (filter === 'friends') {
      conditions.push({ author: { $in: [...(me.friends || []), me._id] } });
    } else if (filter === 'following') {
      conditions.push({ author: { $in: [...(me.following || []), me._id] } });
    } else if (filter === 'media') {
      conditions.push({ 'media.0': { $exists: true } });
    }
  }

  if (cursor) {
    const cursorDate = new Date(cursor);
    if (!Number.isNaN(cursorDate.getTime())) {
      conditions.push({ createdAt: { $lt: cursorDate } });
    }
  }

  const posts = await populatePost(
    Post.find({ $and: conditions })
      .sort({ createdAt: -1 })
      .limit(limitNum + 1)
  ).lean();

  const hasMore = posts.length > limitNum;
  const pagePosts = hasMore ? posts.slice(0, limitNum) : posts;

  res.json({
    posts: pagePosts,
    hasMore,
    nextCursor: hasMore ? pagePosts[pagePosts.length - 1].createdAt : null,
  });
}

export async function getTrending(_req, res) {
  const trending = await cached('posts:trending', 60000, async () => {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const tags = await Post.aggregate([
      { $match: { privacy: 'public', createdAt: { $gte: since }, 'hashtags.0': { $exists: true } } },
      { $unwind: '$hashtags' },
      { $group: { _id: '$hashtags', count: { $sum: 1 }, lastUsed: { $max: '$createdAt' } } },
      { $sort: { count: -1, lastUsed: -1 } },
      { $limit: 8 },
    ]);
    return tags.map((t) => ({ tag: t._id, count: t.count }));
  });

  res.json({ trending });
}

export async function getHashtagPosts(req, res) {
  const tag = String(req.params.tag || '')
    .replace(/^#/, '')
    .toLowerCase();

  const posts = await populatePost(
    Post.find({ $and: [visibilityClause(req.user), { hashtags: tag }] })
      .sort({ createdAt: -1 })
      .limit(40)
  );

  res.json({ tag, posts });
}

export async function getUserPosts(req, res) {
  const { userId } = req.params;
  const me = req.user;
  const isSelf = me._id.toString() === userId;
  const isFriend = me.friends.some((id) => id.toString() === userId);

  const allowedPrivacy = isSelf
    ? ['public', 'friends', 'only_me']
    : isFriend
    ? ['public', 'friends']
    : ['public'];

  const posts = await populatePost(
    Post.find({ author: userId, privacy: { $in: allowedPrivacy } })
      .sort({ createdAt: -1 })
      .limit(30)
  );

  res.json({ posts });
}

export async function getPostById(req, res) {
  const post = await populatePost(Post.findById(req.params.id));
  if (!post) return res.status(404).json({ message: 'Post not found' });
  res.json({ post });
}

export async function createPost(req, res) {
  const { content = '', feeling = '', location = '', privacy, groupId, sharedPostId } = req.body;

  const media = (req.files || []).map((file) => ({
    url: toPublicUploadUrl(file),
    type: file.mimetype.startsWith('video/') ? 'video' : 'image',
  }));

  let parsedPoll = undefined;
  if (req.body.poll) {
    const rawPoll = typeof req.body.poll === 'string' ? JSON.parse(req.body.poll) : req.body.poll;
    if (rawPoll?.question && Array.isArray(rawPoll.options)) {
      const cleanOpts = rawPoll.options
        .map((o) => (typeof o === 'string' ? o.trim() : o?.label?.trim()))
        .filter(Boolean)
        .slice(0, 6);
      if (cleanOpts.length >= 2) {
        parsedPoll = {
          question: String(rawPoll.question).trim(),
          options: cleanOpts.map((label) => ({ label, votes: [] })),
        };
      }
    }
  }

  if (!content.trim() && media.length === 0 && !parsedPoll && !sharedPostId) {
    return res.status(400).json({ message: 'Add text, media, a poll, or a shared post' });
  }

  let group = null;
  if (groupId) {
    const foundGroup = await Group.findById(groupId);
    if (!foundGroup) return res.status(404).json({ message: 'Group not found' });
    group = foundGroup._id;
  }

  let sharedPost = null;
  if (sharedPostId) {
    const original = await Post.findById(sharedPostId);
    if (!original) return res.status(404).json({ message: 'Original post not found' });
    sharedPost = original._id;
    original.shareCount = (original.shareCount || 0) + 1;
    await original.save();
    await createNotification({
      recipient: original.author,
      actor: req.user._id,
      type: 'post_share',
      post: original._id,
    });
    const populatedOriginal = await populatePost(Post.findById(original._id));
    broadcastPost('post:updated', populatedOriginal).catch(() => {});
  }

  const created = await Post.create({
    author: req.user._id,
    content: content.trim(),
    media,
    feeling: feeling.trim(),
    location: location.trim(),
    privacy: ['public', 'friends', 'only_me'].includes(privacy)
      ? privacy
      : req.user.privacy?.defaultPostAudience || 'public',
    group,
    sharedPost,
    ...(parsedPoll ? { poll: parsedPoll } : {}),
  });

  for (const mentionedId of created.mentions || []) {
    await createNotification({
      recipient: mentionedId,
      actor: req.user._id,
      type: 'mention',
      post: created._id,
      meta: created.content.slice(0, 90),
    });
  }

  if (created.hashtags?.length) invalidateCache('posts:trending');
  invalidateCache('stats:');
  return respondWithPost(res, created._id, { status: 201, event: 'post:new' });
}

export async function updatePost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (post.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to edit this post' });
  }

  if (req.body.content !== undefined) post.content = String(req.body.content).trim();
  if (req.body.feeling !== undefined) post.feeling = String(req.body.feeling).trim();
  if (req.body.location !== undefined) post.location = String(req.body.location).trim();
  if (['public', 'friends', 'only_me'].includes(req.body.privacy)) {
    post.privacy = req.body.privacy;
  }

  await post.save();
  return respondWithPost(res, post._id);
}

export async function deletePost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (post.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to delete this post' });
  }

  await post.deleteOne();
  await Promise.all([
    User.updateMany(
      { $or: [{ savedPosts: post._id }, { hiddenPosts: post._id }] },
      { $pull: { savedPosts: post._id, hiddenPosts: post._id } }
    ),
    User.updateMany({ pinnedPost: post._id }, { pinnedPost: null }),
  ]);

  emitToAll('post:deleted', { postId: req.params.id });
  invalidateCache('posts:trending');
  invalidateCache('stats:');
  res.json({ message: 'Post deleted', postId: req.params.id });
}

export async function reactToPost(req, res) {
  const { type = 'like' } = req.body;
  const validTypes = ['like', 'love', 'care', 'haha', 'wow', 'sad'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ message: 'Invalid reaction type' });
  }

  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const idx = post.reactions.findIndex((r) => r.user.toString() === req.user._id.toString());
  let added = false;

  if (idx >= 0) {
    if (post.reactions[idx].type === type) {
      post.reactions.splice(idx, 1);
    } else {
      post.reactions[idx].type = type;
      added = true;
    }
  } else {
    post.reactions.push({ user: req.user._id, type });
    added = true;
  }

  await post.save();

  if (added) {
    await createNotification({
      recipient: post.author,
      actor: req.user._id,
      type: 'post_reaction',
      post: post._id,
      meta: type,
    });
  }

  return respondWithPost(res, post._id);
}

export async function addComment(req, res) {
  const { text } = req.body;
  if (!text?.trim()) {
    return res.status(400).json({ message: 'Comment text is required' });
  }

  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  post.comments.push({ author: req.user._id, text: text.trim() });
  await post.save();

  await createNotification({
    recipient: post.author,
    actor: req.user._id,
    type: 'post_comment',
    post: post._id,
    meta: text.trim().slice(0, 90),
  });

  return respondWithPost(res, post._id, { status: 201 });
}

export async function deleteComment(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const comment = post.comments.id(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });

  const isOwner =
    comment.author.toString() === req.user._id.toString() ||
    post.author.toString() === req.user._id.toString();

  if (!isOwner) {
    return res.status(403).json({ message: 'Not authorized to remove this comment' });
  }

  comment.deleteOne();
  await post.save();
  return respondWithPost(res, post._id);
}

export async function toggleCommentLike(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const comment = post.comments.id(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });

  const uid = req.user._id.toString();
  const idx = comment.likes.findIndex((id) => id.toString() === uid);
  if (idx >= 0) {
    comment.likes.splice(idx, 1);
  } else {
    comment.likes.push(req.user._id);
  }

  await post.save();
  return respondWithPost(res, post._id);
}

export async function addReply(req, res) {
  const { text } = req.body;
  if (!text?.trim()) {
    return res.status(400).json({ message: 'Reply text is required' });
  }

  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const comment = post.comments.id(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });

  comment.replies.push({ author: req.user._id, text: text.trim() });
  await post.save();

  await createNotification({
    recipient: comment.author,
    actor: req.user._id,
    type: 'comment_reply',
    post: post._id,
    meta: text.trim().slice(0, 90),
  });

  return respondWithPost(res, post._id, { status: 201 });
}

export async function votePoll(req, res) {
  const { optionId } = req.body;
  const post = await Post.findById(req.params.id);
  if (!post || !post.poll?.options?.length) {
    return res.status(404).json({ message: 'Poll not found' });
  }

  const uid = req.user._id.toString();
  let matched = false;
  for (const opt of post.poll.options) {
    opt.votes = opt.votes.filter((id) => id.toString() !== uid);
    if (opt._id.toString() === optionId) {
      opt.votes.push(req.user._id);
      matched = true;
    }
  }

  if (!matched) {
    return res.status(400).json({ message: 'Invalid poll option' });
  }

  await post.save();
  return respondWithPost(res, post._id);
}

export async function toggleSavePost(req, res) {
  const postId = req.params.id;
  const exists = await Post.exists({ _id: postId });
  if (!exists) return res.status(404).json({ message: 'Post not found' });

  const alreadySaved = req.user.savedPosts.some((id) => id.toString() === postId);
  const update = alreadySaved
    ? { $pull: { savedPosts: postId } }
    : { $addToSet: { savedPosts: postId } };

  const updated = await User.findByIdAndUpdate(req.user._id, update, { new: true });
  res.json({ saved: !alreadySaved, savedPosts: updated.savedPosts });
}

export async function togglePinPost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (post.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'You can only pin your own posts' });
  }

  const isPinned = String(req.user.pinnedPost || '') === String(post._id);
  req.user.pinnedPost = isPinned ? null : post._id;
  await req.user.save({ validateBeforeSave: false });

  res.json({ pinned: !isPinned, user: req.user.toSafeProfile() });
}

export async function hidePost(req, res) {
  const exists = await Post.exists({ _id: req.params.id });
  if (!exists) return res.status(404).json({ message: 'Post not found' });
  await User.findByIdAndUpdate(req.user._id, { $addToSet: { hiddenPosts: req.params.id } });
  res.json({ hidden: true, postId: req.params.id });
}

export async function unhidePost(req, res) {
  await User.findByIdAndUpdate(req.user._id, { $pull: { hiddenPosts: req.params.id } });
  res.json({ hidden: false, postId: req.params.id });
}
