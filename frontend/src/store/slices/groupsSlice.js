import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchGroups = createAsyncThunk(
  'groups/fetch',
  async ({ q = '', category = '' } = {}) => {
    const { data } = await api.get('/groups', { params: { q, category } });
    return data.groups;
  }
);

export const createGroup = createAsyncThunk(
  'groups/create',
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/groups', formData);
      return data.group;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create group');
    }
  }
);

export const toggleGroupMembership = createAsyncThunk('groups/toggleMember', async (groupId) => {
  const { data } = await api.post(`/groups/${groupId}/membership`);
  return data.group;
});

const groupsSlice = createSlice({
  name: 'groups',
  initialState: {
    items: [],
    loading: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchGroups.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchGroups.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchGroups.rejected, (state) => {
        state.loading = false;
      })
      .addCase(createGroup.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(toggleGroupMembership.fulfilled, (state, action) => {
        const idx = state.items.findIndex((g) => g._id === action.payload._id);
        if (idx >= 0) state.items[idx] = action.payload;
      });
  },
});

export default groupsSlice.reducer;
