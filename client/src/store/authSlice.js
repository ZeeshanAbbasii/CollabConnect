import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import api from '../utils/api';

const initialState = {
  user: null,
  token: localStorage.getItem('token') || '',
  refreshToken: localStorage.getItem('refreshToken') || '',
  loading: false,
  error: '',
};

export const registerUser = createAsyncThunk('auth/register', async (payload) => {
  const res = await api.post('/api/auth/register', payload);
  return res.data;
});

export const loginUser = createAsyncThunk('auth/login', async (payload) => {
  const res = await api.post('/api/auth/login', payload);
  return res.data;
});

export const loadUser = createAsyncThunk('auth/me', async () => {
  const res = await api.get('/api/auth/me');
  return res.data;
});

export const updateProfile = createAsyncThunk('auth/update', async (payload) => {
  const formData = payload instanceof FormData ? payload : new FormData();
  
  // If payload is not FormData, convert it
  if (!(payload instanceof FormData)) {
    Object.keys(payload).forEach(key => {
      formData.append(key, payload[key]);
    });
  }

  const res = await api.put('/api/auth/update', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
});

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  const res = await api.post('/api/auth/logout');
  return res.data;
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = '';
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        // Registration no longer returns tokens - just success message
        // User must login separately
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Registration failed';
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = '';
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.accessToken;
        state.refreshToken = action.payload.refreshToken;
        localStorage.setItem('token', action.payload.accessToken);
        localStorage.setItem('refreshToken', action.payload.refreshToken);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Login failed';
      })
      .addCase(loadUser.pending, (state) => {
        state.loading = true;
        state.error = '';
      })
      .addCase(loadUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
      })
      .addCase(loadUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to load user';
        state.user = null;
      })
      .addCase(updateProfile.pending, (state) => {
        state.loading = true;
        state.error = '';
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Update failed';
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = '';
        state.refreshToken = '';
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
      });
  },
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
