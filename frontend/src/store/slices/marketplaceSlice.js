import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchListings = createAsyncThunk(
  'marketplace/fetch',
  async ({ q = '', category = '' } = {}) => {
    const { data } = await api.get('/marketplace', { params: { q, category } });
    return data.listings;
  }
);

export const createListing = createAsyncThunk(
  'marketplace/create',
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/marketplace', formData);
      return data.listing;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to publish listing');
    }
  }
);

export const toggleListingStatus = createAsyncThunk('marketplace/toggleStatus', async (id) => {
  const { data } = await api.patch(`/marketplace/${id}/status`);
  return data.listing;
});

export const deleteListing = createAsyncThunk('marketplace/delete', async (id) => {
  await api.delete(`/marketplace/${id}`);
  return id;
});

const marketplaceSlice = createSlice({
  name: 'marketplace',
  initialState: {
    items: [],
    loading: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchListings.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchListings.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchListings.rejected, (state) => {
        state.loading = false;
      })
      .addCase(createListing.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(toggleListingStatus.fulfilled, (state, action) => {
        const idx = state.items.findIndex((l) => l._id === action.payload._id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(deleteListing.fulfilled, (state, action) => {
        state.items = state.items.filter((l) => l._id !== action.payload);
      });
  },
});

export default marketplaceSlice.reducer;
