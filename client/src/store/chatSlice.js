import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import api from '../utils/api';

const initialState = {
  users: [],
  rooms: [],
  messages: [],
  activeChat: { type: '', id: '', title: '' },
  typingUsers: {},
  unread: {},
  loading: false,
  error: '',
  search: '',
  roomMembers: {}, // { roomId: { members: [], userRole: '' } }
};

export const fetchUsers = createAsyncThunk('chat/users', async () => {
  const res = await api.get('/api/messages/users');
  return res.data;
});

export const fetchRooms = createAsyncThunk('chat/rooms', async () => {
  const res = await api.get('/api/messages/rooms');
  return res.data;
});

export const createRoom = createAsyncThunk('chat/createRoom', async (payload) => {
  const res = await api.post('/api/messages/room', payload);
  return res.data;
});

export const addRoomMember = createAsyncThunk('chat/addRoomMember', async ({ roomId, userId }) => {
  const res = await api.post(`/api/messages/room/${roomId}/members`, { userId });
  return res.data;
});

export const removeRoomMember = createAsyncThunk('chat/removeRoomMember', async ({ roomId, userId }) => {
  const res = await api.delete(`/api/messages/room/${roomId}/members/${userId}`);
  return { roomId, userId, ...res.data };
});

export const updateRoomMemberRole = createAsyncThunk('chat/updateRoomMemberRole', async ({ roomId, userId, role }) => {
  const res = await api.put(`/api/messages/room/${roomId}/members/${userId}/role`, { role });
  return { roomId, userId, role, ...res.data };
});

export const getRoomMembers = createAsyncThunk('chat/getRoomMembers', async (roomId) => {
  const res = await api.get(`/api/messages/room/${roomId}/members`);
  return { roomId, ...res.data };
});

export const fetchPrivateHistory = createAsyncThunk('chat/privateHistory', async (userId) => {
  const res = await api.get(`/api/messages/private/${userId}`);
  return res.data;
});

export const fetchRoomHistory = createAsyncThunk('chat/roomHistory', async (roomId) => {
  const res = await api.get(`/api/messages/room/${roomId}`);
  return res.data;
});

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveChat(state, action) {
      state.activeChat = action.payload;
      state.messages = []; // Clear messages when switching chats
      if (action.payload?.id) {
        state.unread[action.payload.id] = 0;
      }
    },
    addMessage(state, action) {
      // Prevent duplicate messages by checking if message already exists
      const messageExists = state.messages.some(m => 
        m._id === action.payload._id || 
        (m.tempId && action.payload.tempId && m.tempId === action.payload.tempId)
      );
      
      if (!messageExists) {
        state.messages.push(action.payload);
      } else {
        console.log('Prevented duplicate message:', action.payload._id);
      }
    },
    addOutgoingMessage(state, action) {
      // Add message with 'sent' status immediately
      const message = {
        ...action.payload,
        _id: 'temp-' + Date.now(), // Temporary ID
        status: 'sent',
        timestamp: new Date().toISOString()
      };
      state.messages.push(message);
    },
    incrementUnread(state, action) {
      const id = action.payload;
      if (!id) return;
      state.unread[id] = (state.unread[id] || 0) + 1;
    },
    setMessages(state, action) {
      state.messages = action.payload;
    },
    updateMessageStatus(state, action) {
      const { messageId, status } = action.payload;
      state.messages = state.messages.map((m) => {
        if (m._id === messageId) {
          return { ...m, status };
        }
        // Handle temporary ID update
        if (m._id.startsWith('temp-') && messageId.startsWith('temp-') && m._id === messageId) {
          return { ...m, status };
        }
        return m;
      });
    },
    replaceTempMessage(state, action) {
      const { tempId, realMessage } = action.payload;
      console.log('Replacing temp message:', { tempId, realMessage });
      console.log('Current messages:', state.messages.map(m => ({ _id: m._id, message: m.message })));
      
      const beforeCount = state.messages.length;
      state.messages = state.messages.map((m) => {
        if (m._id === tempId) {
          console.log('Found temp message to replace:', m);
          return { ...realMessage, status: 'delivered' };
        }
        return m;
      });
      
      const afterCount = state.messages.length;
      console.log('Message replacement complete:', { beforeCount, afterCount });
    },
    setTyping(state, action) {
      const { key, username, isTyping } = action.payload;
      const list = state.typingUsers[key] || [];
      const next = isTyping
        ? Array.from(new Set([...list, username]))
        : list.filter((u) => u !== username);
      state.typingUsers[key] = next;
    },
    setSearch(state, action) {
      state.search = action.payload;
    },
    setUsers(state, action) {
      state.users = action.payload;
    },
    setRoomMembers(state, action) {
      const { roomId, members, userRole } = action.payload;
      state.roomMembers[roomId] = { members, userRole };
    },
    clearRoomMembers(state, action) {
      const roomId = action.payload;
      delete state.roomMembers[roomId];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = '';
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload.users;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to load users';
      })
      .addCase(fetchRooms.fulfilled, (state, action) => {
        state.rooms = action.payload.rooms;
      })
      .addCase(createRoom.fulfilled, (state, action) => {
        state.rooms = action.payload.rooms;
      })
      .addCase(fetchPrivateHistory.fulfilled, (state, action) => {
        state.messages = action.payload.messages;
      })
      .addCase(fetchRoomHistory.fulfilled, (state, action) => {
        state.messages = action.payload.messages;
      })
      .addCase(getRoomMembers.fulfilled, (state, action) => {
        const { roomId, members, userRole } = action.payload;
        state.roomMembers[roomId] = { members, userRole };
      })
      .addCase(addRoomMember.fulfilled, (state, action) => {
        // Refresh room members after adding
        // This will trigger a refetch of members
      })
      .addCase(removeRoomMember.fulfilled, (state, action) => {
        const { roomId } = action.payload;
        // Remove from local state if needed
        if (state.roomMembers[roomId]) {
          state.roomMembers[roomId].members = state.roomMembers[roomId].members.filter(
            member => member._id !== action.payload.userId
          );
        }
      })
      .addCase(updateRoomMemberRole.fulfilled, (state, action) => {
        const { roomId, userId, role } = action.payload;
        if (state.roomMembers[roomId]) {
          const member = state.roomMembers[roomId].members.find(m => m._id === userId);
          if (member) {
            member.roomRole = role;
          }
        }
      });
  },
});

export const {
  setActiveChat,
  addMessage,
  addOutgoingMessage,
  incrementUnread,
  setMessages,
  updateMessageStatus,
  replaceTempMessage,
  setTyping,
  setSearch,
  setUsers,
  setRoomMembers,
  clearRoomMembers,
} = chatSlice.actions;

export default chatSlice.reducer;
