import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import './ChatWindow.css';

import MessageBubble from './MessageBubble';
import GroupManagement from './GroupManagement';
import useSocket from '../../hooks/useSocket';
import { fetchPrivateHistory, fetchRoomHistory, setTyping, updateMessageStatus, addOutgoingMessage, replaceTempMessage } from '../../store/chatSlice';

export default function ChatWindow() {
  const dispatch = useDispatch();
  const socket = useSocket();

  const me = useSelector((s) => s.auth.user);
  const { activeChat, messages, typingUsers, search } = useSelector((s) => s.chat);

  const [text, setText] = useState('');
  const [typing, setTypingLocal] = useState(false);
  const [showGroupManagement, setShowGroupManagement] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);
  const listRef = useRef(null);

  const typingKey = useMemo(() => `${activeChat.type}:${activeChat.id}`, [activeChat]);
  const typingList = typingUsers[typingKey] || [];

  const filteredMessages = useMemo(() => {
    const q = (localSearch || '').trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => (m.message || '').toLowerCase().includes(q));
  }, [messages, localSearch]);

  useEffect(() => {
    if (!activeChat.id) return;

    // Reset auto-scroll when switching chats
    setShouldAutoScroll(true);

    if (activeChat.type === 'private') {
      dispatch(fetchPrivateHistory(activeChat.id));
    }

    if (activeChat.type === 'group') {
      dispatch(fetchRoomHistory(activeChat.id));
      if (socket) socket.emit('joinRoom', activeChat.id);
    }
  }, [dispatch, activeChat, socket]);

  useEffect(() => {
    if (!listRef.current) return;
    
    const handleScroll = () => {
      if (!listRef.current) return;
      const { scrollTop, scrollHeight, clientHeight } = listRef.current;
      const isAtBottom = scrollTop + clientHeight >= scrollHeight - 50; // 50px threshold
      setShouldAutoScroll(isAtBottom);
    };

    const currentRef = listRef.current;
    currentRef.addEventListener('scroll', handleScroll);
    
    return () => {
      if (currentRef) {
        currentRef.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  useEffect(() => {
    if (!listRef.current || !shouldAutoScroll) return;
    
    // Immediate scroll to prevent visual jump
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, shouldAutoScroll]);

  useEffect(() => {
    if (!socket) return;

    const onUserTyping = ({ username }) => {
      if (!username) return;
      dispatch(setTyping({ key: typingKey, username, isTyping: true }));
    };

    const onUserStopTyping = ({ username }) => {
      if (!username) return;
      dispatch(setTyping({ key: typingKey, username, isTyping: false }));
    };

    socket.on('userTyping', onUserTyping);
    socket.on('userStopTyping', onUserStopTyping);

    return () => {
      socket.off('userTyping', onUserTyping);
      socket.off('userStopTyping', onUserStopTyping);
    };
  }, [dispatch, socket, typingKey]);

  const send = async () => {
    if (!text.trim() || !socket || !me || !activeChat.id || isSending) {
      console.log('Send failed:', { 
        hasText: !!text.trim(), 
        hasSocket: !!socket, 
        hasUser: !!me, 
        hasActiveChat: !!activeChat.id,
        socketConnected: socket?.connected,
        isSending
      });
      return;
    }

    setIsSending(true);
    const tempId = 'temp-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    const messagePayload = {
      senderId: me._id,
      receiverId: activeChat.type === 'private' ? activeChat.id : null,
      roomId: activeChat.type === 'group' ? activeChat.id : null,
      message: text.trim(),
      type: activeChat.type,
      tempId,
    };

    // Add message immediately with 'sent' status
    dispatch(addOutgoingMessage({
      ...messagePayload,
      _id: tempId,
      senderId: { _id: me._id, username: me.username, avatar: me.avatar }
    }));

    // Scroll immediately to prevent visual jump
    requestAnimationFrame(() => {
      if (listRef.current) {
        listRef.current.scrollTop = listRef.current.scrollHeight;
      }
    });

    console.log('Sending message:', messagePayload);
    socket.emit('sendMessage', messagePayload);

    setText('');
    setTypingLocal(false);
    socket.emit('stopTyping', {
      roomId: activeChat.type === 'group' ? activeChat.id : null,
      receiverId: activeChat.type === 'private' ? activeChat.id : null,
      username: me.username,
    });

    // Reset sending state after a short delay
    setTimeout(() => {
      setIsSending(false);
      setShouldAutoScroll(true); // Force auto-scroll after sending
    }, 500);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const onType = (v) => {
    setText(v);
    if (!socket || !me || !activeChat.id) return;

    if (!typing) {
      setTypingLocal(true);
      socket.emit('typing', {
        roomId: activeChat.type === 'group' ? activeChat.id : null,
        receiverId: activeChat.type === 'private' ? activeChat.id : null,
        username: me.username,
      });

      window.setTimeout(() => {
        setTypingLocal(false);
        socket.emit('stopTyping', {
          roomId: activeChat.type === 'group' ? activeChat.id : null,
          receiverId: activeChat.type === 'private' ? activeChat.id : null,
          username: me.username,
        });
      }, 1200);
    }
  };

  const markRead = useCallback(() => {
    if (!socket || !me || !activeChat.id || messages.length === 0) return;
    
    const lastOther = [...messages].reverse().find((m) => m.senderId?._id !== me._id && m.status !== 'read');
    if (!lastOther) return;

    socket.emit('messageRead', {
      messageId: lastOther._id,
      roomId: activeChat.type === 'group' ? activeChat.id : null,
      receiverId: activeChat.type === 'private' ? activeChat.id : null,
    });
  }, [socket, me, messages, activeChat]);

  useEffect(() => {
    markRead();
  }, [markRead]);

  return (
    <section className="chatWindow surface">
      <div className="chatTop">
        <div className="chatHeader">
          <div>
            <div className="chatTitle">{activeChat.title || 'Select a chat'}</div>
            <div className="chatHint">Real-time messaging</div>
          </div>
          {activeChat.type === 'group' && (
            <button 
              className="groupManageBtn" 
              onClick={() => setShowGroupManagement(true)}
              title="Manage Group"
            >
              <img 
                src="./assets/settings.png" 
                alt="Settings" 
                style={{ width: '16px', height: '16px' }}
              />
            </button>
          )}
        </div>
        {activeChat.id && (
          <div className="searchContainer">
            <input
              type="text"
              className="searchInput"
              placeholder="Search messages..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
            />
            {localSearch && (
              <button 
                className="clearSearchBtn" 
                onClick={() => setLocalSearch('')}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        )}
      </div>

      <div className="chatMessages" ref={listRef}>
        {filteredMessages.length === 0 && localSearch ? (
          <div className="noSearchResults">
            <span>No messages found for "{localSearch}"</span>
          </div>
        ) : (
          filteredMessages.map((m) => {
            const mine = m.senderId?._id ? m.senderId._id === me?._id : m.senderId === me?._id;
            // Create a unique key that handles both temp and real messages
            const uniqueKey = m.tempId ? m.tempId : m._id;
            return (
              <MessageBubble 
                key={uniqueKey} 
                mine={mine} 
                message={m} 
                searchTerm={localSearch}
              />
            );
          })
        )}
      </div>

      {typingList.length ? (
        <div className="typing">{typingList[0]} is typing…</div>
      ) : (
        <div className="typing spacer" />
      )}

      <div className="chatComposer">
        <textarea
          className="input composer"
          value={text}
          onChange={(e) => onType(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (!socket || !me || !activeChat.id) return;
            socket.emit('stopTyping', {
              roomId: activeChat.type === 'group' ? activeChat.id : null,
              receiverId: activeChat.type === 'private' ? activeChat.id : null,
              username: me.username,
            });
          }}
          placeholder="Write a message…"
          rows={2}
        />
        <button 
          className="btn" 
          type="button" 
          onClick={send}
          disabled={isSending || !text.trim()}
        >
          {isSending ? (
            <span className="btnLoading">
              <span className="btnSpinner"></span>
              Sending...
            </span>
          ) : (
            'Send'
          )}
        </button>
      </div>

      {showGroupManagement && activeChat.type === 'group' && (
        <GroupManagement
          roomId={activeChat.id}
          onClose={() => setShowGroupManagement(false)}
        />
      )}
    </section>
  );
}
