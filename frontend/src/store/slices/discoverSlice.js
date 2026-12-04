import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';
import { deleteEvent, rsvpEvent } from './eventsSlice';

export const fetchTrending = createAsyncThunk('discover/trending', async () => {
  const { data } = await api.get('/posts/trending');
  return data.trending;
});

export const fetchBirthdays = createAsyncThunk('discover/birthdays', async () => {
  const { data } = await api.get('/users/birthdays');
  return data;
});

export const fetchUpcomingEvents = createAsyncThunk('discover/upcomingEvents', async () => {
  const { data } = await api.get('/events', { params: { filter: 'upcoming', limit: 3 } });
  return data.events;
});

const discoverSlice = createSlice({
  name: 'discover',
  initialState: {
    trending: [],
    birthdays: { today: [], upcoming: [] },
    upcomingEvents: [],
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTrending.fulfilled, (state, action) => {
        state.trending = action.payload || [];
      })
      .addCase(fetchBirthdays.fulfilled, (state, action) => {
        state.birthdays = {
          today: action.payload?.today || [],
          upcoming: action.payload?.upcoming || [],
        };
      })
      .addCase(fetchUpcomingEvents.fulfilled, (state, action) => {
        state.upcomingEvents = action.payload || [];
      })
      .addCase(rsvpEvent.fulfilled, (state, action) => {
        const idx = state.upcomingEvents.findIndex((e) => e._id === action.payload._id);
        if (idx >= 0) state.upcomingEvents[idx] = action.payload;
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        state.upcomingEvents = state.upcomingEvents.filter((e) => e._id !== action.payload);
      });
  },
});

export default discoverSlice.reducer;
