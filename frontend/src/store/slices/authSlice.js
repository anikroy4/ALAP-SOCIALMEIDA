import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { setAccessToken } from '../../services/api';

function extractErr(err, fallback) {
  return err.response?.data?.message || err.message || fallback;
}

export const hydrateSession = createAsyncThunk('auth/hydrate', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/refresh');
    setAccessToken(data.accessToken);
    return data;
  } catch (err) {
    setAccessToken(null);
    return rejectWithValue(extractErr(err, 'Not signed in'));
  }
});

export const registerUser = createAsyncThunk(
  'auth/register',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/register', payload);
      setAccessToken(data.accessToken);
      return data;
    } catch (err) {
      return rejectWithValue(extractErr(err, 'Registration failed'));
    }
  }
);

export const loginUser = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', payload);
    setAccessToken(data.accessToken);
    return data;
  } catch (err) {
    return rejectWithValue(extractErr(err, 'Invalid credentials'));
  }
});

export const demoLoginUser = createAsyncThunk(
  'auth/demoLogin',
  async (email = 'anika@alap.social', { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/demo', { email });
      setAccessToken(data.accessToken);
      return data;
    } catch (err) {
      return rejectWithValue(extractErr(err, 'Demo login unavailable'));
    }
  }
);

export const googleLoginUser = createAsyncThunk(
  'auth/googleLogin',
  async (credential, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/google', { credential });
      setAccessToken(data.accessToken);
      return data;
    } catch (err) {
      return rejectWithValue(extractErr(err, 'Google sign-in failed'));
    }
  }
);

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    setAccessToken(null);
  }
});

export const verifyEmailAccount = createAsyncThunk(
  'auth/verifyEmail',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/verify-email', payload);
      return data;
    } catch (err) {
      return rejectWithValue(extractErr(err, 'Verification failed'));
    }
  }
);

export const resendVerificationMail = createAsyncThunk(
  'auth/resendVerification',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/resend-verification');
      return data;
    } catch (err) {
      return rejectWithValue(extractErr(err, 'Could not resend email'));
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  'auth/updateProfile',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.put('/users/profile', payload);
      return data.user;
    } catch (err) {
      return rejectWithValue(extractErr(err, 'Profile update failed'));
    }
  }
);

export const uploadUserMedia = createAsyncThunk(
  'auth/uploadMedia',
  async ({ type, file }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post(`/users/profile/media/${type}`, formData);
      return data.user;
    } catch (err) {
      return rejectWithValue(extractErr(err, 'Image upload failed'));
    }
  }
);

export const updateUserSettings = createAsyncThunk(
  'auth/updateSettings',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.put('/users/settings', payload);
      return data.user;
    } catch (err) {
      return rejectWithValue(extractErr(err, 'Settings update failed'));
    }
  }
);

const initialState = {
  user: null,
  accessToken: null,
  initialized: false,
  loading: false,
  error: null,
  verificationMeta: null, // { mailPreviewUrl, devOtp }
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthUser(state, action) {
      state.user = action.payload;
    },
    setSessionFromRefresh(state, action) {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
    },
    clearSession(state) {
      state.user = null;
      state.accessToken = null;
      state.verificationMeta = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
    syncSavedPosts(state, action) {
      if (state.user) {
        state.user.savedPosts = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateSession.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.initialized = true;
      })
      .addCase(hydrateSession.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.initialized = true;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.verificationMeta = {
          mailPreviewUrl: action.payload.mailPreviewUrl || null,
          devOtp: action.payload.devOtp || null,
        };
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(demoLoginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(demoLoginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
      })
      .addCase(demoLoginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(googleLoginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(googleLoginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
      })
      .addCase(googleLoginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.verificationMeta = null;
      })
      .addCase(verifyEmailAccount.fulfilled, (state, action) => {
        if (action.payload.user) {
          state.user = action.payload.user;
        }
        state.verificationMeta = null;
      })
      .addCase(resendVerificationMail.fulfilled, (state, action) => {
        state.verificationMeta = {
          mailPreviewUrl: action.payload.mailPreviewUrl || null,
          devOtp: action.payload.devOtp || null,
        };
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(uploadUserMedia.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(updateUserSettings.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const {
  setAuthUser,
  setSessionFromRefresh,
  clearSession,
  clearAuthError,
  syncSavedPosts,
} = authSlice.actions;

export default authSlice.reducer;
