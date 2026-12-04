import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';
import { setAuthUser, syncSavedPosts } from './authSlice';

const errMsg = (err, fallback) => err.response?.data?.message || fallback;

export const fetchFeed = createAsyncThunk(
  'posts/fetchFeed',
  async ({ filter = 'all', cursor = null } = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/posts', {
        params: { filter, limit: 10, ...(cursor ? { cursor } : {}) },
      });
      return { ...data, filter, cursor };
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to load feed'));
    }
  }
);

export const createPost = createAsyncThunk('posts/create', async (formData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/posts', formData);
    return data.post;
  } catch (err) {
    return rejectWithValue(errMsg(err, 'Failed to publish post'));
  }
});

export const updatePost = createAsyncThunk(
  'posts/update',
  async ({ postId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/posts/${postId}`, payload);
      return data.post;
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to update post'));
    }
  }
);

export const deletePost = createAsyncThunk('posts/delete', async (postId, { rejectWithValue }) => {
  try {
    await api.delete(`/posts/${postId}`);
    return postId;
  } catch (err) {
    return rejectWithValue(errMsg(err, 'Failed to delete post'));
  }
});

function postAction(type, request) {
  return createAsyncThunk(`posts/${type}`, async (args, { rejectWithValue }) => {
    try {
      const { data } = await request(args);
      return data.post;
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Action failed'));
    }
  });
}

export const reactToPost = postAction('react', ({ postId, type }) =>
  api.post(`/posts/${postId}/react`, { type })
);
export const addPostComment = postAction('addComment', ({ postId, text }) =>
  api.post(`/posts/${postId}/comments`, { text })
);
export const deletePostComment = postAction('deleteComment', ({ postId, commentId }) =>
  api.delete(`/posts/${postId}/comments/${commentId}`)
);
export const togglePostCommentLike = postAction('toggleCommentLike', ({ postId, commentId }) =>
  api.post(`/posts/${postId}/comments/${commentId}/like`)
);
export const addCommentReply = postAction('addReply', ({ postId, commentId, text }) =>
  api.post(`/posts/${postId}/comments/${commentId}/replies`, { text })
);
export const votePostPoll = postAction('votePoll', ({ postId, optionId }) =>
  api.post(`/posts/${postId}/poll/vote`, { optionId })
);

export const toggleSavePost = createAsyncThunk(
  'posts/toggleSave',
  async (postId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post(`/posts/${postId}/save`);
      dispatch(syncSavedPosts(data.savedPosts));
      return { postId, saved: data.saved };
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to save post'));
    }
  }
);

export const togglePinPost = createAsyncThunk(
  'posts/togglePin',
  async (postId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post(`/posts/${postId}/pin`);
      dispatch(setAuthUser(data.user));
      return { postId, pinned: data.pinned };
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to pin post'));
    }
  }
);

export const hidePost = createAsyncThunk('posts/hide', async (postId, { rejectWithValue }) => {
  try {
    await api.post(`/posts/${postId}/hide`);
    return postId;
  } catch (err) {
    return rejectWithValue(errMsg(err, 'Failed to hide post'));
  }
});

function upsertExisting(state, post) {
  if (!post?._id) return;
  for (const list of [state.items, state.pendingNew]) {
    const idx = list.findIndex((p) => p._id === post._id);
    if (idx >= 0) list[idx] = post;
  }
}

function removeEverywhere(state, postId) {
  state.items = state.items.filter((p) => p._id !== postId);
  state.pendingNew = state.pendingNew.filter((p) => p._id !== postId);
}

const postsSlice = createSlice({
  name: 'posts',
  initialState: {
    items: [],
    pendingNew: [],
    filter: 'all',
    nextCursor: null,
    hasMore: false,
    loading: false,
    loadingMore: false,
    creating: false,
    latestRequestId: null,
    error: null,
  },
  reducers: {
    setFeedFilter(state, action) {
      if (state.filter === action.payload) return;
      state.filter = action.payload;
      state.items = [];
      state.pendingNew = [];
      state.nextCursor = null;
      state.hasMore = false;
    },
    receiveLivePost(state, action) {
      const { post, currentUserId, friendIds = [] } = action.payload;
      if (!post?._id) return;
      if (state.items.some((p) => p._id === post._id)) return;
      if (state.pendingNew.some((p) => p._id === post._id)) return;
      if (state.filter === 'media' && !post.media?.length) return;
      if (state.filter === 'friends') {
        const authorId = post.author?._id;
        if (authorId !== currentUserId && !friendIds.includes(authorId)) return;
      }
      if (post.author?._id === currentUserId) {
        state.items.unshift(post);
      } else {
        state.pendingNew.unshift(post);
      }
    },
    flushPendingPosts(state) {
      const ids = new Set(state.items.map((p) => p._id));
      state.items = [...state.pendingNew.filter((p) => !ids.has(p._id)), ...state.items];
      state.pendingNew = [];
    },
    applyLivePostUpdate(state, action) {
      upsertExisting(state, action.payload);
    },
    applyLivePostDelete(state, action) {
      removeEverywhere(state, action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeed.pending, (state, action) => {
        if (action.meta.arg?.cursor) {
          state.loadingMore = true;
        } else {
          state.loading = true;
          state.latestRequestId = action.meta.requestId;
        }
        state.error = null;
      })
      .addCase(fetchFeed.fulfilled, (state, action) => {
        const { posts, nextCursor, hasMore, cursor, filter } = action.payload;
        if (filter !== state.filter) {
          state.loadingMore = false;
          return;
        }
        if (cursor) {
          state.loadingMore = false;
          const ids = new Set(state.items.map((p) => p._id));
          state.items.push(...posts.filter((p) => !ids.has(p._id)));
        } else {
          if (action.meta.requestId !== state.latestRequestId) return;
          state.loading = false;
          state.items = posts;
          state.pendingNew = [];
        }
        state.nextCursor = nextCursor;
        state.hasMore = hasMore;
      })
      .addCase(fetchFeed.rejected, (state, action) => {
        state.loading = false;
        state.loadingMore = false;
        state.error = action.payload;
      })
      .addCase(createPost.pending, (state) => {
        state.creating = true;
      })
      .addCase(createPost.fulfilled, (state, action) => {
        state.creating = false;
        const post = action.payload;
        if (post.group) return; // circle posts live on the circle page
        if (!state.items.some((p) => p._id === post._id)) state.items.unshift(post);
      })
      .addCase(createPost.rejected, (state) => {
        state.creating = false;
      })
      .addCase(deletePost.fulfilled, (state, action) => removeEverywhere(state, action.payload))
      .addCase(hidePost.fulfilled, (state, action) => removeEverywhere(state, action.payload))
      .addMatcher(
        (action) =>
          action.type.endsWith('/fulfilled') &&
          [
            updatePost.typePrefix,
            reactToPost.typePrefix,
            addPostComment.typePrefix,
            deletePostComment.typePrefix,
            togglePostCommentLike.typePrefix,
            addCommentReply.typePrefix,
            votePostPoll.typePrefix,
          ].some((prefix) => action.type.startsWith(prefix)),
        (state, action) => upsertExisting(state, action.payload)
      );
  },
});

export const {
  setFeedFilter,
  receiveLivePost,
  flushPendingPosts,
  applyLivePostUpdate,
  applyLivePostDelete,
} = postsSlice.actions;
export default postsSlice.reducer;
