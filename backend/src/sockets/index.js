import jwt from 'jsonwebtoken';
import { getAccessSecret } from '../middleware/auth.js';
import User from '../models/User.js';

// Map<userId, Set<socketId>>
const onlineUsers = new Map();
let ioInstance = null;

export function getIO() {
  return ioInstance;
}

export function getOnlineUserIds() {
  return Array.from(onlineUsers.keys());
}

export function getOnlineCount() {
  return onlineUsers.size;
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
}

export function emitToUsers(userIds, event, payload) {
  if (!ioInstance || !userIds?.length) return;
  const rooms = userIds.map((id) => `user:${id.toString()}`);
  ioInstance.to(rooms).emit(event, payload);
}

export function emitToAll(event, payload) {
  if (!ioInstance) return;
  ioInstance.emit(event, payload);
}

/**
 * Privacy-aware post broadcast.
 * - only_me: author only
 * - friends: author + friends rooms
 * - public: author + friends + followers + active public feed room
 */
export async function broadcastPost(event, post) {
  if (!ioInstance || !post) return;
  const authorId = (post.author?._id || post.author)?.toString();
  if (!authorId) return;

  if (post.privacy === 'public') {
    ioInstance.emit(event, post);
    return;
  }

  const rooms = [`user:${authorId}`];
  if (post.privacy === 'friends') {
    const author = await User.findById(authorId).select('friends').lean();
    for (const friendId of author?.friends || []) {
      rooms.push(`user:${friendId.toString()}`);
    }
  }
  ioInstance.to(rooms).emit(event, post);
}

export function initSockets(io) {
  ioInstance = io;

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, getAccessSecret());
      const user = await User.findById(decoded.sub)
        .select('_id name privacy friends')
        .lean();
      if (!user) return next(new Error('User not found'));

      socket.userId = user._id.toString();
      socket.showOnline = user.privacy?.showOnlineStatus !== false;
      socket.friendIds = (user.friends || []).map((id) => id.toString());
      next();
    } catch {
      next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    const uid = socket.userId;
    socket.join(`user:${uid}`);

    // Send ONLY this user's currently online friends (O(friends) instead of O(all users))
    const onlineFriends = socket.friendIds.filter((fid) => onlineUsers.has(fid));
    if (socket.showOnline) {
      const isFirstConnection = !onlineUsers.has(uid);
      if (isFirstConnection) {
        onlineUsers.set(uid, new Set());
      }
      onlineUsers.get(uid).add(socket.id);

      socket.emit('presence:update', [...onlineFriends, uid]);
      if (isFirstConnection && socket.friendIds.length > 0) {
        emitToUsers(socket.friendIds, 'presence:changed', { userId: uid, online: true });
      }
    } else {
      socket.emit('presence:update', onlineFriends);
    }

    socket.on('chat:typing', ({ recipientId, conversationId, isTyping }) => {
      if (!recipientId) return;
      emitToUser(recipientId, 'chat:typing', {
        conversationId,
        userId: uid,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('chat:read', ({ recipientId, conversationId }) => {
      if (!recipientId) return;
      emitToUser(recipientId, 'chat:read', {
        conversationId,
        readerId: uid,
      });
    });

    socket.on('disconnect', async () => {
      const set = onlineUsers.get(uid);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          onlineUsers.delete(uid);
          if (socket.friendIds.length > 0) {
            emitToUsers(socket.friendIds, 'presence:changed', { userId: uid, online: false });
          }
          try {
            await User.findByIdAndUpdate(uid, { lastActiveAt: new Date() });
          } catch {
            // ignore disconnect update error
          }
        }
      }
    });
  });
}
