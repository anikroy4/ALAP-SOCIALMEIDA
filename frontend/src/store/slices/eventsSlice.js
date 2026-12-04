import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';

const errMsg = (err, fallback) => err.response?.data?.message || fallback;

export const fetchEvents = createAsyncThunk('events/fetch', async (filter = 'upcoming') => {
  const { data } = await api.get('/events', { params: { filter } });
  return { filter, events: data.events };
});

export const createEvent = createAsyncThunk('events/create', async (formData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/events', formData);
    return data.event;
  } catch (err) {
    return rejectWithValue(errMsg(err, 'Failed to create event'));
  }
});

export const rsvpEvent = createAsyncThunk(
  'events/rsvp',
  async ({ eventId, status }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/events/${eventId}/rsvp`, { status });
      return data.event;
    } catch (err) {
      return rejectWithValue(errMsg(err, 'Failed to update RSVP'));
    }
  }
);

export const deleteEvent = createAsyncThunk('events/delete', async (eventId, { rejectWithValue }) => {
  try {
    await api.delete(`/events/${eventId}`);
    return eventId;
  } catch (err) {
    return rejectWithValue(errMsg(err, 'Failed to cancel event'));
  }
});

const eventsSlice = createSlice({
  name: 'events',
  initialState: {
    items: [],
    filter: 'upcoming',
    loading: false,
  },
  reducers: {
    setEventsFilter(state, action) {
      state.filter = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEvents.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        if (action.payload.filter !== state.filter) return;
        state.loading = false;
        state.items = action.payload.events;
      })
      .addCase(fetchEvents.rejected, (state) => {
        state.loading = false;
      })
      .addCase(createEvent.fulfilled, (state, action) => {
        if (['upcoming', 'going', 'hosting'].includes(state.filter)) {
          state.items.push(action.payload);
          state.items.sort((a, b) =>
            state.filter === 'hosting'
              ? new Date(b.startsAt) - new Date(a.startsAt)
              : new Date(a.startsAt) - new Date(b.startsAt)
          );
        }
      })
      .addCase(rsvpEvent.fulfilled, (state, action) => {
        const idx = state.items.findIndex((e) => e._id === action.payload._id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        state.items = state.items.filter((e) => e._id !== action.payload);
      });
  },
});

export const { setEventsFilter } = eventsSlice.actions;
export default eventsSlice.reducer;
