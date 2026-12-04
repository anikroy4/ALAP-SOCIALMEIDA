import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchStories = createAsyncThunk('stories/fetch', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/stories');
    return data.storyGroups;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load stories');
  }
});

export const createStory = createAsyncThunk(
  'stories/create',
  async (formData, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post('/stories', formData);
      dispatch(fetchStories());
      return data.story;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to share story');
    }
  }
);

export const markStoryViewed = createAsyncThunk('stories/view', async (storyId) => {
  const { data } = await api.post(`/stories/${storyId}/view`);
  return data.story;
});

export const reactToStory = createAsyncThunk('stories/react', async ({ storyId, emoji }) => {
  const { data } = await api.post(`/stories/${storyId}/react`, { emoji });
  return data.story;
});

export const deleteStory = createAsyncThunk(
  'stories/delete',
  async (storyId, { dispatch }) => {
    await api.delete(`/stories/${storyId}`);
    dispatch(fetchStories());
    return storyId;
  }
);

const storiesSlice = createSlice({
  name: 'stories',
  initialState: {
    groups: [],
    loading: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStories.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchStories.fulfilled, (state, action) => {
        state.loading = false;
        state.groups = action.payload;
      })
      .addCase(fetchStories.rejected, (state) => {
        state.loading = false;
      })
      .addCase(markStoryViewed.fulfilled, (state, action) => {
        const updated = action.payload;
        for (const group of state.groups) {
          const idx = group.stories.findIndex((s) => s._id === updated._id);
          if (idx >= 0) {
            group.stories[idx] = updated;
          }
        }
      });
  },
});

export default storiesSlice.reducer;
