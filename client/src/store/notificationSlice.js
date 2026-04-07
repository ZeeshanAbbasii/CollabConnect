import { createAsyncThunk, createSlice, nanoid } from '@reduxjs/toolkit';

import api from '../utils/api';

const initialState = {
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: '',
  toasts: [],
};

export const fetchNotifications = createAsyncThunk('notifications/fetch', async () => {
  const res = await api.get('/api/notifications');
  return res.data;
});

export const markAllRead = createAsyncThunk('notifications/markAllRead', async () => {
  const res = await api.put('/api/notifications/read-all');
  return res.data;
});

export const markOneRead = createAsyncThunk('notifications/markOneRead', async (id) => {
  const res = await api.put(`/api/notifications/${id}/read`);
  return res.data;
});

export const deleteNotification = createAsyncThunk('notifications/delete', async (id) => {
  const res = await api.delete(`/api/notifications/${id}`);
  return { id, data: res.data };
});

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    pushToast: {
      reducer(state, action) {
        state.toasts.unshift(action.payload);
      },
      prepare({ variant, title, message }) {
        return {
          payload: {
            id: nanoid(),
            variant,
            title,
            message,
            createdAt: Date.now(),
          },
        };
      },
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    addIncomingNotification(state, action) {
      state.notifications.unshift(action.payload);
      state.unreadCount += 1;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
        state.error = '';
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.notifications = action.payload.notifications;
        state.unreadCount = action.payload.unreadCount;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to load notifications';
      })
      .addCase(markAllRead.fulfilled, (state) => {
        state.notifications = state.notifications.map((n) => ({ ...n, isRead: true }));
        state.unreadCount = 0;
      })
      .addCase(markOneRead.fulfilled, (state, action) => {
        const updated = action.payload.notification;
        state.notifications = state.notifications.map((n) => (n._id === updated._id ? updated : n));
        state.unreadCount = state.notifications.filter((n) => !n.isRead).length;
      })
      .addCase(deleteNotification.fulfilled, (state, action) => {
        state.notifications = state.notifications.filter((n) => n._id !== action.payload.id);
        state.unreadCount = state.notifications.filter((n) => !n.isRead).length;
      });
  },
});

export const { pushToast, removeToast, addIncomingNotification } = notificationSlice.actions;

export function showToast(payload) {
  return (dispatch) => {
    const action = pushToast(payload);
    dispatch(action);

    window.setTimeout(() => {
      dispatch(removeToast(action.payload.id));
    }, 3000);
  };
}

export default notificationSlice.reducer;
