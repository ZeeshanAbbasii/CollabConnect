import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import './DocEditor.css';

import useSocket from '../../hooks/useSocket';
import {
  updateActiveDocContent,
  updateActiveDocTitle,
  updateDoc,
} from '../../store/docSlice';
import { showToast } from '../../store/notificationSlice';

export default function DocEditor() {
  const dispatch = useDispatch();
  const socket = useSocket();

  const me = useSelector((s) => s.auth.user);
  const { activeDoc, saving } = useSelector((s) => s.docs);

  const [lastSaved, setLastSaved] = useState('');
  const saveTimer = useRef(null);

  const docId = activeDoc?._id;

  const collaborators = useMemo(() => {
    const list = activeDoc?.collaborators || [];
    return list.map((c) => ({
      id: c._id || c,
      username: c.username || 'User',
      avatar: c.avatar || '',
    }));
  }, [activeDoc]);

  useEffect(() => {
    if (!socket || !docId) return;
    socket.emit('joinDoc', docId);

    return () => {
      socket.emit('leaveDoc', docId);
    };
  }, [socket, docId]);

  useEffect(() => {
    if (!socket) return;

    const onDocUpdate = (payload) => {
      if (!payload || payload.docId !== docId) return;
      if (typeof payload.title === 'string') dispatch(updateActiveDocTitle(payload.title));
      if (typeof payload.content === 'string') dispatch(updateActiveDocContent(payload.content));
    };

    socket.on('docUpdate', onDocUpdate);
    return () => socket.off('docUpdate', onDocUpdate);
  }, [socket, dispatch, docId]);

  const scheduleSave = (next) => {
    if (!docId) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);

    saveTimer.current = window.setTimeout(async () => {
      const action = await dispatch(updateDoc({ id: docId, data: next }));
      if (action.meta.requestStatus === 'fulfilled') {
        setLastSaved(new Date().toLocaleTimeString());
      }
    }, 600);
  };

  const onChangeTitle = (v) => {
    dispatch(updateActiveDocTitle(v));
    if (socket && docId) socket.emit('docUpdate', { docId, title: v });
    scheduleSave({ title: v, content: activeDoc?.content || '' });
  };

  const onChangeContent = (v) => {
    dispatch(updateActiveDocContent(v));
    if (socket && docId) socket.emit('docUpdate', { docId, content: v });
    scheduleSave({ title: activeDoc?.title || '', content: v });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/documents`);
      dispatch(showToast({ variant: 'info', title: 'Link copied', message: 'Share documents page link' }));
    } catch (err) {
      dispatch(showToast({ variant: 'error', title: 'Failed', message: 'Clipboard blocked' }));
    }
  };

  if (!activeDoc) return null;

  return (
    <section className="editor surface">
      <div className="editorTop">
        <div className="topLeft">
          <input
            className="input title"
            value={activeDoc.title}
            onChange={(e) => onChangeTitle(e.target.value)}
          />
          <div className="meta">
            <span>Owner: {activeDoc.ownerId?.username || '—'}</span>
            <span>Last saved: {saving ? 'saving…' : lastSaved || '—'}</span>
          </div>
        </div>

        <div className="topRight">
          <div className="collabAvatars">
            {[{ id: me?._id, username: me?.username || 'Me' }, ...collaborators]
              .slice(0, 6)
              .map((c) => (
                <div key={c.id} className="avatar" title={c.username}>
                  {(c.username || 'U')[0].toUpperCase()}
                </div>
              ))}
          </div>

          <button className="miniBtn" type="button" onClick={copyLink}>
            Copy Link
          </button>
        </div>
      </div>

      <textarea
        className="input area"
        value={activeDoc.content}
        onChange={(e) => onChangeContent(e.target.value)}
        placeholder="Start collaborating…"
      />
    </section>
  );
}
