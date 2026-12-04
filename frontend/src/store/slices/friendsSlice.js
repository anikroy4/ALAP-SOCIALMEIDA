import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';
import { setAuthUser } from './authSlice';

export const fetchFriendsOverview = createAsyncThunk(
  'friends/overview',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/users/friends/overview');
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load friends');
    }
  }
);

export const sendFriendRequest = createAsyncThunk(
  'friends/sendRequest',
  async (userId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post(`/users/${userId}/friend-request`);
      dispatch(setAuthUser(data.user));
      dispatch(fetchFriendsOverview());
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to send request');
    }
  }
);

export const acceptFriendRequest = createAsyncThunk(
  'friends/acceptRequest',
  async (userId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post(`/users/${userId}/friend-accept`);
      dispatch(setAuthUser(data.user));
      dispatch(fetchFriendsOverview());
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to accept request');
    }
  }
);

export const declineFriendRequest = createAsyncThunk(
  'friends/declineRequest',
  async (userId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post(`/users/${userId}/friend-decline`);
      dispatch(setAuthUser(data.user));
      dispatch(fetchFriendsOverview());
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to decline request');
    }
  }
);

export const cancelFriendRequest = createAsyncThunk(
  'friends/cancelRequest',
  async (userId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/users/${userId}/friend-cancel`);
      dispatch(setAuthUser(data.user));
      dispatch(fetchFriendsOverview());
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to cancel request');
    }
  }
);

export const unfriendUser = createAsyncThunk(
  'friends/unfriend',
  async (userId, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/users/${userId}/unfriend`);
      dispatch(setAuthUser(data.user));
      dispatch(fetchFriendsOverview());
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to remove friend');
    }
  }
);

const friendsSlice = createSlice({
  name: 'friends',
  initialState: {
    friends: [],
    receivedRequests: [],
    sentRequests: [],
    suggestions: [],
    loading: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFriendsOverview.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchFriendsOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.friends = action.payload.friends || [];
        state.receivedRequests = action.payload.receivedRequests || [];
        state.sentRequests = action.payload.sentRequests || [];
        state.suggestions = action.payload.suggestions || [];
      })
      .addCase(fetchFriendsOverview.rejected, (state) => {
        state.loading = false;
      });
  },
});

export default friendsSlice.reducer;
