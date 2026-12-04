import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchConversations = createAsyncThunk('chat/fetchConversations', async () => {
  const { data } = await api.get('/chat/conversations');
  return data.conversations;
});

export const startConversation = createAsyncThunk(
  'chat/startConversation',
  async (participantId) => {
    const { data } = await api.post('/chat/conversations', { participantId });
    return data.conversation;
  }
);

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async (arg) => {
    const conversationId = typeof arg === 'string' ? arg : arg.conversationId;
    const before = typeof arg === 'string' ? null : arg.before;
    const { data } = await api.get(`/chat/conversations/${conversationId}/messages`, {
      params: before ? { before } : undefined,
    });
    return {
      conversationId,
      before,
      messages: data.messages,
      hasMore: Boolean(data.hasMore),
      nextCursor: data.nextCursor || null,
    };
  }
);

export const sendChatMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ conversationId, text, mediaFile }) => {
    const formData = new FormData();
    if (text) formData.append('text', text);
    if (mediaFile) formData.append('media', mediaFile);
    const { data } = await api.post(`/chat/conversations/${conversationId}/messages`, formData);
    return data;
  }
);

export const reactToMessage = createAsyncThunk('chat/reactMessage', async ({ messageId, emoji }) => {
  const { data } = await api.post(`/chat/messages/${messageId}/react`, { emoji });
  return { conversationId: String(data.conversationId), message: data.message };
});

export const unsendMessage = createAsyncThunk('chat/unsendMessage', async (messageId) => {
  const { data } = await api.delete(`/chat/messages/${messageId}`);
  return { conversationId: String(data.conversationId), message: data.message };
});

function applyMessageUpdate(state, { conversationId, message }) {
  const list = state.messagesByConvo[conversationId];
  if (list) {
    const idx = list.findIndex((m) => m._id === message._id);
    if (idx >= 0) list[idx] = message;
  }
  const convo = state.conversations.find((c) => c._id === conversationId);
  if (convo?.lastMessage?._id === message._id) {
    convo.lastMessage = message;
  }
}

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    conversations: [],
    activeConversationId: null,
    messagesByConvo: {},
    hasMoreByConvo: {},
    nextCursorByConvo: {},
    onlineUsers: [],
    typingByConvo: {},
    loadingConvos: false,
    loadingMessages: false,
  },
  reducers: {
    setActiveConversation(state, action) {
      state.activeConversationId = action.payload;
      const target = state.conversations.find((c) => c._id === action.payload);
      if (target) target.unreadCount = 0;
    },
    setOnlineUsers(state, action) {
      state.onlineUsers = action.payload || [];
    },
    updateUserPresence(state, action) {
      const { userId, online } = action.payload;
      if (!userId) return;
      if (online) {
        if (!state.onlineUsers.includes(userId)) state.onlineUsers.push(userId);
      } else {
        state.onlineUsers = state.onlineUsers.filter((id) => id !== userId);
      }
    },
    setTypingState(state, action) {
      const { conversationId, userId, isTyping } = action.payload;
      const list = state.typingByConvo[conversationId] || [];
      state.typingByConvo[conversationId] = isTyping
        ? Array.from(new Set([...list, userId]))
        : list.filter((id) => id !== userId);
    },
    receiveLiveMessage(state, action) {
      const { conversation, message, currentUserId } = action.payload;
      const cid = conversation._id;

      if (!state.messagesByConvo[cid]) state.messagesByConvo[cid] = [];
      if (!state.messagesByConvo[cid].some((m) => m._id === message._id)) {
        state.messagesByConvo[cid].push(message);
      }

      const idx = state.conversations.findIndex((c) => c._id === cid);
      const prevUnread = idx >= 0 ? state.conversations[idx].unreadCount || 0 : 0;
      const isFromOther = message.sender?._id !== currentUserId;
      const isViewing = state.activeConversationId === cid;

      if (idx >= 0) state.conversations.splice(idx, 1);
      state.conversations.unshift({
        ...conversation,
        unreadCount: isFromOther && !isViewing ? prevUnread + 1 : 0,
      });

      // Sender stopped typing once their message lands
      if (state.typingByConvo[cid]) {
        state.typingByConvo[cid] = state.typingByConvo[cid].filter(
          (id) => id !== message.sender?._id
        );
      }
    },
    receiveMessageUpdate(state, action) {
      applyMessageUpdate(state, action.payload);
    },
    markConversationReadLive(state, action) {
      const { conversationId, readerId } = action.payload;
      for (const m of state.messagesByConvo[conversationId] || []) {
        if (!m.readBy?.includes(readerId)) {
          m.readBy = [...(m.readBy || []), readerId];
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.loadingConvos = true;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.loadingConvos = false;
        state.conversations = action.payload;
      })
      .addCase(fetchConversations.rejected, (state) => {
        state.loadingConvos = false;
      })
      .addCase(startConversation.fulfilled, (state, action) => {
        const convo = action.payload;
        if (!state.conversations.some((c) => c._id === convo._id)) {
          state.conversations.unshift(convo);
        }
        state.activeConversationId = convo._id;
      })
      .addCase(fetchMessages.pending, (state) => {
        state.loadingMessages = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.loadingMessages = false;
        const { conversationId, before, messages, hasMore, nextCursor } = action.payload;
        if (before) {
          const existing = state.messagesByConvo[conversationId] || [];
          const ids = new Set(existing.map((m) => m._id));
          state.messagesByConvo[conversationId] = [
            ...messages.filter((m) => !ids.has(m._id)),
            ...existing,
          ];
        } else {
          state.messagesByConvo[conversationId] = messages;
        }
        state.hasMoreByConvo[conversationId] = hasMore;
        state.nextCursorByConvo[conversationId] = nextCursor;
        const convo = state.conversations.find((c) => c._id === conversationId);
        if (convo) convo.unreadCount = 0;
      })
      .addCase(fetchMessages.rejected, (state) => {
        state.loadingMessages = false;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        const { conversation, message } = action.payload;
        const cid = conversation._id;
        if (!state.messagesByConvo[cid]) state.messagesByConvo[cid] = [];
        if (!state.messagesByConvo[cid].some((m) => m._id === message._id)) {
          state.messagesByConvo[cid].push(message);
        }
        const idx = state.conversations.findIndex((c) => c._id === cid);
        if (idx >= 0) state.conversations.splice(idx, 1);
        state.conversations.unshift({ ...conversation, unreadCount: 0 });
      })
      .addCase(reactToMessage.fulfilled, (state, action) => applyMessageUpdate(state, action.payload))
      .addCase(unsendMessage.fulfilled, (state, action) => applyMessageUpdate(state, action.payload));
  },
});

export const {
  setActiveConversation,
  setOnlineUsers,
  updateUserPresence,
  setTypingState,
  receiveLiveMessage,
  receiveMessageUpdate,
  markConversationReadLive,
} = chatSlice.actions;

export default chatSlice.reducer;
