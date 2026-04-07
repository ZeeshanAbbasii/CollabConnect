import { configureStore } from '@reduxjs/toolkit';

import authReducer from './authSlice';
import chatReducer from './chatSlice';
import docReducer from './docSlice';
import notificationReducer from './notificationSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    chat: chatReducer,
    docs: docReducer,
    notifications: notificationReducer,
  },
});

export default store;
