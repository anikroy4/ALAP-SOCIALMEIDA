import { toPublicUploadUrl } from '../middleware/upload.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { emitToUser } from '../sockets/index.js';

const PARTICIPANT_FIELDS = 'name username avatar lastActiveAt isVerified';

export async function getConversations(req, res) {
  const convos = await Conversation.find({ participants: req.user._id })
    .sort({ lastMessageAt: -1 })
    .limit(50)
    .populate('participants', PARTICIPANT_FIELDS)
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'name username avatar' },
    })
    .lean();

  if (convos.length === 0) {
    return res.json({ conversations: [] });
  }

  // Single aggregation instead of N+1 countDocuments queries
  const convoIds = convos.map((c) => c._id);
  const unreadAgg = await Message.aggregate([
    {
      $match: {
        conversation: { $in: convoIds },
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
      },
    },
    { $group: { _id: '$conversation', count: { $sum: 1 } } },
  ]);

  const unreadMap = new Map(unreadAgg.map((row) => [row._id.toString(), row.count]));
  const withUnread = convos.map((c) => ({
    ...c,
    unreadCount: unreadMap.get(c._id.toString()) || 0,
  }));

  res.json({ conversations: withUnread });
}

export async function getOrCreateConversation(req, res) {
  const { participantId } = req.body;
  if (!participantId) {
    return res.status(400).json({ message: 'participantId is required' });
  }
  if (participantId === req.user._id.toString()) {
    return res.status(400).json({ message: 'Cannot start a chat with yourself' });
  }

  const other = await User.findById(participantId);
  if (!other) return res.status(404).json({ message: 'User not found' });

  let convo = await Conversation.findOne({
    participants: { $all: [req.user._id, other._id], $size: 2 },
  })
    .populate('participants', PARTICIPANT_FIELDS)
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'name username avatar' },
    });

  if (!convo) {
    convo = await Conversation.create({
      participants: [req.user._id, other._id],
      lastMessageAt: new Date(),
    });
    convo = await Conversation.findById(convo._id)
      .populate('participants', PARTICIPANT_FIELDS)
      .populate('lastMessage');
  }

  res.json({ conversation: { ...convo.toObject(), unreadCount: 0 } });
}

export async function getMessages(req, res) {
  const { conversationId } = req.params;
  const { before, limit = 40 } = req.query;
  const limitNum = Math.min(100, Math.max(10, Number(limit) || 40));

  const convo = await Conversation.findOne({
    _id: conversationId,
    participants: req.user._id,
  }).lean();

  if (!convo) {
    return res.status(404).json({ message: 'Conversation not found' });
  }

  const filter = { conversation: conversationId };
  if (before) {
    const beforeDate = new Date(before);
    if (!Number.isNaN(beforeDate.getTime())) {
      filter.createdAt = { $lt: beforeDate };
    }
  }

  // Fetch newest slice in descending order, then reverse for chronological display
  const raw = await Message.find(filter)
    .sort({ createdAt: -1 })
    .limit(limitNum + 1)
    .populate('sender', 'name username avatar')
    .lean();

  const hasMore = raw.length > limitNum;
  const messages = (hasMore ? raw.slice(0, limitNum) : raw).reverse();

  if (!before) {
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
      },
      { $addToSet: { readBy: req.user._id } }
    );

    const otherId = convo.participants.find((id) => id.toString() !== req.user._id.toString());
    if (otherId) {
      emitToUser(otherId, 'chat:read', {
        conversationId,
        readerId: req.user._id.toString(),
      });
    }
  }

  res.json({
    messages,
    hasMore,
    nextCursor: hasMore && messages.length > 0 ? messages[0].createdAt : null,
  });
}

export async function sendMessage(req, res) {
  const { conversationId } = req.params;
  const { text = '' } = req.body;
  const mediaUrl = req.file ? toPublicUploadUrl(req.file) : '';

  if (!text.trim() && !mediaUrl) {
    return res.status(400).json({ message: 'Message text or image is required' });
  }

  const convo = await Conversation.findOne({
    _id: conversationId,
    participants: req.user._id,
  });

  if (!convo) {
    return res.status(404).json({ message: 'Conversation not found' });
  }

  const created = await Message.create({
    conversation: convo._id,
    sender: req.user._id,
    text: text.trim(),
    mediaUrl,
    readBy: [req.user._id],
  });

  convo.lastMessage = created._id;
  convo.lastMessageAt = created.createdAt;
  await convo.save();

  const populatedMsg = await Message.findById(created._id).populate(
    'sender',
    'name username avatar'
  );

  const populatedConvo = await Conversation.findById(convo._id)
    .populate('participants', PARTICIPANT_FIELDS)
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'name username avatar' },
    });

  // Notify every participant in real time
  for (const participantId of convo.participants) {
    emitToUser(participantId, 'chat:message', {
      conversation: populatedConvo,
      message: populatedMsg,
    });
  }

  res.status(201).json({ message: populatedMsg, conversation: populatedConvo });
}

async function loadMessageForParticipant(messageId, userId) {
  const msg = await Message.findById(messageId);
  if (!msg) return null;
  const convo = await Conversation.findOne({ _id: msg.conversation, participants: userId });
  if (!convo) return null;
  return { msg, convo };
}

async function emitMessageUpdate(convo, messageId) {
  const populated = await Message.findById(messageId).populate('sender', 'name username avatar');
  for (const participantId of convo.participants) {
    emitToUser(participantId, 'chat:message:updated', {
      conversationId: convo._id.toString(),
      message: populated,
    });
  }
  return populated;
}

export async function reactToMessage(req, res) {
  const { emoji } = req.body;
  if (!emoji || String(emoji).length > 8) {
    return res.status(400).json({ message: 'A valid emoji is required' });
  }

  const found = await loadMessageForParticipant(req.params.messageId, req.user._id);
  if (!found) return res.status(404).json({ message: 'Message not found' });
  const { msg, convo } = found;

  if (msg.unsent) {
    return res.status(400).json({ message: 'Cannot react to an unsent message' });
  }

  const uid = req.user._id.toString();
  const idx = msg.reactions.findIndex((r) => r.user.toString() === uid);
  if (idx >= 0 && msg.reactions[idx].emoji === emoji) {
    msg.reactions.splice(idx, 1);
  } else if (idx >= 0) {
    msg.reactions[idx].emoji = emoji;
  } else {
    msg.reactions.push({ user: req.user._id, emoji });
  }

  await msg.save();
  const message = await emitMessageUpdate(convo, msg._id);
  res.json({ conversationId: convo._id, message });
}

export async function unsendMessage(req, res) {
  const found = await loadMessageForParticipant(req.params.messageId, req.user._id);
  if (!found) return res.status(404).json({ message: 'Message not found' });
  const { msg, convo } = found;

  if (msg.sender.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'You can only unsend your own messages' });
  }

  msg.unsent = true;
  msg.text = '';
  msg.mediaUrl = '';
  msg.reactions = [];
  await msg.save();

  const message = await emitMessageUpdate(convo, msg._id);
  res.json({ conversationId: convo._id, message });
}
