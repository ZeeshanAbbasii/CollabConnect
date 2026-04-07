import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import api from '../utils/api';

const initialState = {
  documents: [],
  activeDoc: null,
  saving: false,
  error: '',
};

export const fetchDocs = createAsyncThunk('docs/list', async () => {
  const res = await api.get('/api/docs');
  return res.data;
});

export const createDoc = createAsyncThunk('docs/create', async (payload) => {
  const res = await api.post('/api/docs', payload);
  return res.data;
});

export const fetchDoc = createAsyncThunk('docs/get', async (id) => {
  const res = await api.get(`/api/docs/${id}`);
  return res.data;
});

export const updateDoc = createAsyncThunk('docs/update', async ({ id, data }) => {
  const res = await api.put(`/api/docs/${id}`, data);
  return res.data;
});

export const deleteDoc = createAsyncThunk('docs/delete', async (id) => {
  const res = await api.delete(`/api/docs/${id}`);
  return { id, data: res.data };
});

export const addCollaborator = createAsyncThunk('docs/addCollaborator', async ({ id, email }) => {
  const res = await api.post(`/api/docs/${id}/collaborators`, { email });
  return res.data;
});

const docSlice = createSlice({
  name: 'docs',
  initialState,
  reducers: {
    setActiveDoc(state, action) {
      state.activeDoc = action.payload;
    },
    updateActiveDocContent(state, action) {
      if (!state.activeDoc) return;
      state.activeDoc = { ...state.activeDoc, content: action.payload };
    },
    updateActiveDocTitle(state, action) {
      if (!state.activeDoc) return;
      state.activeDoc = { ...state.activeDoc, title: action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDocs.fulfilled, (state, action) => {
        state.documents = action.payload.documents;
      })
      .addCase(createDoc.fulfilled, (state, action) => {
        state.documents = [action.payload.document, ...state.documents];
        state.activeDoc = action.payload.document;
      })
      .addCase(fetchDoc.fulfilled, (state, action) => {
        state.activeDoc = action.payload.document;
      })
      .addCase(updateDoc.pending, (state) => {
        state.saving = true;
      })
      .addCase(updateDoc.fulfilled, (state, action) => {
        state.saving = false;
        state.activeDoc = action.payload.document;
        state.documents = state.documents.map((d) => (d._id === action.payload.document._id ? action.payload.document : d));
      })
      .addCase(updateDoc.rejected, (state) => {
        state.saving = false;
      })
      .addCase(deleteDoc.fulfilled, (state, action) => {
        state.documents = state.documents.filter((d) => d._id !== action.payload.id);
        if (state.activeDoc?._id === action.payload.id) state.activeDoc = null;
      })
      .addCase(addCollaborator.fulfilled, (state, action) => {
        state.activeDoc = action.payload.document;
        state.documents = state.documents.map((d) => (d._id === action.payload.document._id ? action.payload.document : d));
      });
  },
});

export const { setActiveDoc, updateActiveDocContent, updateActiveDocTitle } = docSlice.actions;
export default docSlice.reducer;
