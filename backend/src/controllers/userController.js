import mongoose from 'mongoose';
import { clearRefreshCookie } from '../middleware/auth.js';
import { toPublicUploadUrl } from '../middleware/upload.js';
import Event from '../models/Event.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { createNotification } from '../utils/notify.js';

const USER_CARD_FIELDS = 'name username avatar bio work location friends isVerified lastActiveAt';

export async function getProfile(req, res) {
  const { idOrUsername } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrUsername)
    ? { _id: idOrUsername }
    : { username: idOrUsername.toLowerCase() };

  const target = await User.findOne(query)
    .populate('friends', USER_CARD_FIELDS)
    .populate('followers', USER_CARD_FIELDS)
    .populate('following', USER_CARD_FIELDS);
  if (!target) {
    return res.status(404).json({ message: 'User not found' });
  }

  const me = req.user;
  const targetIdStr = target._id.toString();
  const meIdStr = me._id.toString();

  let relationshipStatus = 'none';
  if (targetIdStr === meIdStr) {
    relationshipStatus = 'self';
  } else if (me.friends.some((id) => id.toString() === targetIdStr)) {
    relationshipStatus = 'friends';
  } else if (me.friendRequestsSent.some((id) => id.toString() === targetIdStr)) {
    relationshipStatus = 'request_sent';
  } else if (me.friendRequestsReceived.some((id) => id.toString() === targetIdStr)) {
    relationshipStatus = 'request_received';
  }

  const myFriendSet = new Set(me.friends.map((id) => id.toString()));
  const mutualFriends = target.friends.filter((f) => myFriendSet.has(f._id.toString()));

  // Photos extracted from posts visible to viewer
  const privacyFilter =
    relationshipStatus === 'self'
      ? ['public', 'friends', 'only_me']
      : relationshipStatus === 'friends'
      ? ['public', 'friends']
      : ['public'];

  const photoPosts = await Post.find({
    author: target._id,
    privacy: { $in: privacyFilter },
    'media.0': { $exists: true },
  })
    .sort({ createdAt: -1 })
    .limit(24)
    .select('media createdAt');

  const photos = photoPosts.flatMap((p) =>
    p.media
      .filter((m) => m.type === 'image')
      .map((m) => ({ url: m.url, postId: p._id, createdAt: p.createdAt }))
  );

  const postsCount = await Post.countDocuments({
    author: target._id,
    privacy: { $in: privacyFilter },
  });

  const isFollowing = me.following.some((id) => id.toString() === targetIdStr);

  res.json({
    profile: target.toSafeProfile(),
    relationshipStatus,
    isFollowing,
    mutualFriendsCount: mutualFriends.length,
    mutualFriends: mutualFriends.slice(0, 6),
    postsCount,
    photos,
  });
}

export async function updateProfile(req, res) {
  const allowed = [
    'name',
    'username',
    'bio',
    'work',
    'education',
    'location',
    'hometown',
    'website',
    'relationship',
  ];

  const user = req.user;

  if (req.body.birthday !== undefined) {
    if (!req.body.birthday) {
      user.birthday = null;
    } else {
      const parsed = new Date(req.body.birthday);
      if (Number.isNaN(parsed.getTime()) || parsed > new Date()) {
        return res.status(400).json({ message: 'Please provide a valid birthday' });
      }
      user.birthday = parsed;
    }
  }

  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      if (field === 'username') {
        const clean = String(req.body.username)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9._-]/g, '');
        if (clean.length < 3) {
          return res.status(400).json({ message: 'Username must be at least 3 valid characters' });
        }
        const exists = await User.exists({ username: clean, _id: { $ne: user._id } });
        if (exists) {
          return res.status(409).json({ message: 'That username is already taken' });
        }
        user.username = clean;
      } else {
        user[field] = String(req.body[field]).trim();
      }
    }
  }

  await user.save();
  res.json({ user: user.toSafeProfile() });
}

export async function getBirthdays(req, res) {
  const me = await User.findById(req.user._id).populate('friends', 'name username avatar birthday');
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const result = { today: [], upcoming: [] };

  for (const friend of me.friends) {
    if (!friend.birthday) continue;
    const born = new Date(friend.birthday);
    const next = new Date(today.getFullYear(), born.getUTCMonth(), born.getUTCDate());
    if (next < today) next.setFullYear(today.getFullYear() + 1);
    const daysAway = Math.round((next - today) / 86400000);

    const entry = {
      user: {
        _id: friend._id,
        name: friend.name,
        username: friend.username,
        avatar: friend.avatar,
      },
      daysAway,
      date: next,
      turning: next.getFullYear() - born.getUTCFullYear(),
    };

    if (daysAway === 0) result.today.push(entry);
    else if (daysAway <= 30) result.upcoming.push(entry);
  }

  result.upcoming.sort((a, b) => a.daysAway - b.daysAway);
  res.json(result);
}

export async function searchUsers(req, res) {
  const q = String(req.query.q || '').trim();
  const limitNum = Math.min(20, Math.max(1, Number(req.query.limit) || 8));
  const filter = {};
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { username: regex }, { location: regex }];
  }

  const users = await User.find(filter)
    .sort({ lastActiveAt: -1 })
    .select('name username avatar location isVerified')
    .limit(limitNum)
    .lean();

  res.json({ users });
}

export async function discoverPeople(req, res) {
  const q = String(req.query.q || '').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limitNum = Math.min(30, Math.max(6, Number(req.query.limit) || 12));
  const me = req.user;

  const excludeIds = [
    me._id,
    ...(me.friends || []),
    ...(me.friendRequestsReceived || []),
    ...(me.friendRequestsSent || []),
  ];

  const filter = { _id: { $nin: excludeIds } };
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { username: regex }, { bio: regex }, { location: regex }];
  }

  const [rows, total] = await Promise.all([
    User.find(filter)
      .sort({ lastActiveAt: -1 })
      .skip((page - 1) * limitNum)
      .limit(limitNum)
      .select(USER_CARD_FIELDS)
      .lean(),
    User.countDocuments(filter),
  ]);

  const myFriendIds = new Set((me.friends || []).map((id) => id.toString()));
  const people = rows.map((u) => ({
    ...u,
    mutualFriendsCount: (u.friends || []).filter((id) => myFriendIds.has(id.toString())).length,
  }));

  res.json({
    people,
    page,
    total,
    hasMore: page * limitNum < total,
  });
}

export async function updateProfileMedia(req, res) {
  const { type } = req.params; // 'avatar' | 'cover'
  if (!['avatar', 'cover'].includes(type)) {
    return res.status(400).json({ message: 'Media type must be avatar or cover' });
  }
  if (!req.file) {
    return res.status(400).json({ message: 'Please upload an image file' });
  }

  const url = toPublicUploadUrl(req.file);
  if (type === 'avatar') {
    req.user.avatar = url;
  } else {
    req.user.coverPhoto = url;
  }

  await req.user.save({ validateBeforeSave: false });
  res.json({ user: req.user.toSafeProfile(), url });
}

export async function getFriendsOverview(req, res) {
  const me = await User.findById(req.user._id)
    .populate('friends', USER_CARD_FIELDS)
    .populate('friendRequestsReceived', USER_CARD_FIELDS)
    .populate('friendRequestsSent', USER_CARD_FIELDS);

  const excludeIds = new Set([
    me._id.toString(),
    ...me.friends.map((u) => u._id.toString()),
    ...me.friendRequestsReceived.map((u) => u._id.toString()),
    ...me.friendRequestsSent.map((u) => u._id.toString()),
  ]);

  const candidates = await User.find({
    _id: { $nin: Array.from(excludeIds) },
  })
    .select(USER_CARD_FIELDS)
    .limit(20);

  const myFriendIds = new Set(me.friends.map((f) => f._id.toString()));

  const withMutuals = (list) =>
    list.map((u) => {
      const obj = u.toObject();
      obj.mutualFriendsCount = (obj.friends || []).filter((id) =>
        myFriendIds.has(id.toString())
      ).length;
      return obj;
    });

  res.json({
    friends: withMutuals(me.friends),
    receivedRequests: withMutuals(me.friendRequestsReceived),
    sentRequests: withMutuals(me.friendRequestsSent),
    suggestions: withMutuals(candidates),
  });
}

export async function sendFriendRequest(req, res) {
  const targetId = req.params.id;
  const meId = req.user._id;

  if (targetId === meId.toString()) {
    return res.status(400).json({ message: 'You cannot send a friend request to yourself' });
  }

  const target = await User.findById(targetId);
  if (!target) return res.status(404).json({ message: 'User not found' });

  if (req.user.friends.some((id) => id.toString() === targetId)) {
    return res.status(400).json({ message: 'You are already friends' });
  }

  // If target already sent us a request, automatically accept it!
  if (req.user.friendRequestsReceived.some((id) => id.toString() === targetId)) {
    return acceptFriendRequest(req, res);
  }

  await Promise.all([
    User.findByIdAndUpdate(meId, { $addToSet: { friendRequestsSent: target._id } }),
    User.findByIdAndUpdate(target._id, { $addToSet: { friendRequestsReceived: meId } }),
  ]);

  await createNotification({
    recipient: target._id,
    actor: meId,
    type: 'friend_request',
  });

  const updatedMe = await User.findById(meId);
  res.json({ message: 'Friend request sent', user: updatedMe.toSafeProfile() });
}

export async function acceptFriendRequest(req, res) {
  const senderId = req.params.id;
  const meId = req.user._id;

  const sender = await User.findById(senderId);
  if (!sender) return res.status(404).json({ message: 'User not found' });

  await Promise.all([
    User.findByIdAndUpdate(meId, {
      $pull: { friendRequestsReceived: sender._id, friendRequestsSent: sender._id },
      $addToSet: { friends: sender._id, following: sender._id },
    }),
    User.findByIdAndUpdate(sender._id, {
      $pull: { friendRequestsSent: meId, friendRequestsReceived: meId },
      $addToSet: { friends: meId, following: meId },
    }),
  ]);

  await createNotification({
    recipient: sender._id,
    actor: meId,
    type: 'friend_accept',
  });

  const updatedMe = await User.findById(meId);
  res.json({ message: 'Friend request accepted', user: updatedMe.toSafeProfile() });
}

export async function declineFriendRequest(req, res) {
  const senderId = req.params.id;
  const meId = req.user._id;

  await Promise.all([
    User.findByIdAndUpdate(meId, { $pull: { friendRequestsReceived: senderId } }),
    User.findByIdAndUpdate(senderId, { $pull: { friendRequestsSent: meId } }),
  ]);

  const updatedMe = await User.findById(meId);
  res.json({ message: 'Friend request declined', user: updatedMe.toSafeProfile() });
}

export async function cancelFriendRequest(req, res) {
  const targetId = req.params.id;
  const meId = req.user._id;

  await Promise.all([
    User.findByIdAndUpdate(meId, { $pull: { friendRequestsSent: targetId } }),
    User.findByIdAndUpdate(targetId, { $pull: { friendRequestsReceived: meId } }),
  ]);

  const updatedMe = await User.findById(meId);
  res.json({ message: 'Friend request cancelled', user: updatedMe.toSafeProfile() });
}

export async function unfriendUser(req, res) {
  const targetId = req.params.id;
  const meId = req.user._id;

  await Promise.all([
    User.findByIdAndUpdate(meId, { $pull: { friends: targetId } }),
    User.findByIdAndUpdate(targetId, { $pull: { friends: meId } }),
  ]);

  const updatedMe = await User.findById(meId);
  res.json({ message: 'Removed from friends', user: updatedMe.toSafeProfile() });
}

export async function toggleFollow(req, res) {
  const targetId = req.params.id;
  const meId = req.user._id;
  if (targetId === meId.toString()) {
    return res.status(400).json({ message: 'Cannot follow yourself' });
  }

  const alreadyFollowing = req.user.following.some((id) => id.toString() === targetId);
  if (alreadyFollowing) {
    await Promise.all([
      User.findByIdAndUpdate(meId, { $pull: { following: targetId } }),
      User.findByIdAndUpdate(targetId, { $pull: { followers: meId } }),
    ]);
  } else {
    await Promise.all([
      User.findByIdAndUpdate(meId, { $addToSet: { following: targetId } }),
      User.findByIdAndUpdate(targetId, { $addToSet: { followers: meId } }),
    ]);
    await createNotification({
      recipient: targetId,
      actor: meId,
      type: 'new_follower',
    });
  }

  const [updatedMe, updatedTarget] = await Promise.all([
    User.findById(meId),
    User.findById(targetId).select('followers following'),
  ]);
  res.json({
    following: !alreadyFollowing,
    followersCount: updatedTarget?.followers?.length || 0,
    followingCount: updatedTarget?.following?.length || 0,
    user: updatedMe.toSafeProfile(),
  });
}

export async function updateSettings(req, res) {
  const user = req.user;
  const {
    defaultPostAudience,
    profileVisibility,
    whoCanSendRequests,
    whoCanMessageMe,
    showOnlineStatus,
    showReadReceipts,
    allowTagging,
    searchableByEmail,
    notificationSettings,
    preferences,
  } = req.body;

  if (['public', 'friends', 'only_me'].includes(defaultPostAudience)) {
    user.privacy.defaultPostAudience = defaultPostAudience;
  }
  if (['public', 'friends'].includes(profileVisibility)) {
    user.privacy.profileVisibility = profileVisibility;
  }
  if (['everyone', 'friends_of_friends'].includes(whoCanSendRequests)) {
    user.privacy.whoCanSendRequests = whoCanSendRequests;
  }
  if (['everyone', 'friends'].includes(whoCanMessageMe)) {
    user.privacy.whoCanMessageMe = whoCanMessageMe;
  }
  if (typeof showOnlineStatus === 'boolean') user.privacy.showOnlineStatus = showOnlineStatus;
  if (typeof showReadReceipts === 'boolean') user.privacy.showReadReceipts = showReadReceipts;
  if (typeof allowTagging === 'boolean') user.privacy.allowTagging = allowTagging;
  if (typeof searchableByEmail === 'boolean') user.privacy.searchableByEmail = searchableByEmail;

  if (notificationSettings && typeof notificationSettings === 'object') {
    const keys = [
      'reactions',
      'comments',
      'friendRequests',
      'followers',
      'mentions',
      'events',
      'emailDigest',
    ];
    for (const k of keys) {
      if (typeof notificationSettings[k] === 'boolean') {
        user.notificationSettings[k] = notificationSettings[k];
      }
    }
  }

  if (preferences && typeof preferences === 'object') {
    if (['cobalt', 'indigo', 'emerald', 'rose', 'amber', 'ink'].includes(preferences.accentColor)) {
      user.preferences.accentColor = preferences.accentColor;
    }
    if (['comfortable', 'compact'].includes(preferences.density)) {
      user.preferences.density = preferences.density;
    }
    if (typeof preferences.autoplayVideos === 'boolean') {
      user.preferences.autoplayVideos = preferences.autoplayVideos;
    }
    if (typeof preferences.language === 'string' && preferences.language.trim()) {
      user.preferences.language = preferences.language.trim().slice(0, 40);
    }
  }

  await user.save({ validateBeforeSave: false });
  res.json({ user: user.toSafeProfile() });
}

export async function getBlockedUsers(req, res) {
  const me = await User.findById(req.user._id).populate('blockedUsers', USER_CARD_FIELDS).lean();
  res.json({ blockedUsers: me?.blockedUsers || [] });
}

export async function blockUser(req, res) {
  const targetId = req.params.id;
  const meId = req.user._id;
  if (targetId === meId.toString()) {
    return res.status(400).json({ message: 'You cannot block yourself' });
  }
  const exists = await User.exists({ _id: targetId });
  if (!exists) return res.status(404).json({ message: 'User not found' });

  await Promise.all([
    User.findByIdAndUpdate(meId, {
      $addToSet: { blockedUsers: targetId },
      $pull: {
        friends: targetId,
        followers: targetId,
        following: targetId,
        friendRequestsReceived: targetId,
        friendRequestsSent: targetId,
      },
    }),
    User.findByIdAndUpdate(targetId, {
      $pull: {
        friends: meId,
        followers: meId,
        following: meId,
        friendRequestsReceived: meId,
        friendRequestsSent: meId,
      },
    }),
  ]);

  const updatedMe = await User.findById(meId);
  res.json({ message: 'User blocked', user: updatedMe.toSafeProfile() });
}

export async function unblockUser(req, res) {
  const targetId = req.params.id;
  const updatedMe = await User.findByIdAndUpdate(
    req.user._id,
    { $pull: { blockedUsers: targetId } },
    { new: true }
  );
  res.json({ message: 'User unblocked', user: updatedMe.toSafeProfile() });
}

export async function exportMyData(req, res) {
  const [me, posts, events] = await Promise.all([
    User.findById(req.user._id)
      .populate('friends', 'name username')
      .populate('followers', 'name username')
      .populate('following', 'name username')
      .lean(),
    Post.find({ author: req.user._id }).sort({ createdAt: -1 }).lean(),
    Event.find({ $or: [{ host: req.user._id }, { going: req.user._id }] }).lean(),
  ]);

  res.json({
    exportedAt: new Date().toISOString(),
    account: {
      name: me.name,
      username: me.username,
      email: me.email,
      bio: me.bio,
      work: me.work,
      education: me.education,
      location: me.location,
      hometown: me.hometown,
      website: me.website,
      relationship: me.relationship,
      birthday: me.birthday,
      createdAt: me.createdAt,
      privacy: me.privacy,
      notificationSettings: me.notificationSettings,
      preferences: me.preferences,
    },
    connections: {
      friends: me.friends || [],
      followers: me.followers || [],
      following: me.following || [],
    },
    posts,
    events,
  });
}

export async function deleteAccount(req, res) {
  const { password } = req.body || {};
  const user = await User.findById(req.user._id).select('+password');
  if (!user) return res.status(404).json({ message: 'Account not found' });

  if (user.password) {
    if (!password) {
      return res.status(400).json({ message: 'Enter your password to confirm account deletion' });
    }
    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(400).json({ message: 'Incorrect password' });
    }
  }

  const uid = user._id;
  await Promise.all([
    Post.deleteMany({ author: uid }),
    User.updateMany(
      {},
      {
        $pull: {
          friends: uid,
          followers: uid,
          following: uid,
          friendRequestsReceived: uid,
          friendRequestsSent: uid,
          blockedUsers: uid,
        },
      }
    ),
    user.deleteOne(),
  ]);

  clearRefreshCookie(res);
  res.json({ message: 'Your Alap account has been permanently deleted' });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' });
  }

  const user = await User.findById(req.user._id).select('+password');
  if (user.password) {
    if (!currentPassword) {
      return res.status(400).json({ message: 'Current password is required' });
    }
    const valid = await user.comparePassword(currentPassword);
    if (!valid) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated successfully' });
}
