import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import './ChatPage.css';

import ChatWindow from '../../components/Chat/ChatWindow';

import {
  createRoom,
  fetchRooms,
  fetchUsers,
  incrementUnread,
  setActiveChat,
  setSearch,
  setUsers,
  addMessage,
  replaceTempMessage,
  updateMessageStatus,
} from '../../store/chatSlice';
import { loadUser } from '../../store/authSlice';
import useSocket from '../../hooks/useSocket';

export default function ChatPage() {
  const dispatch = useDispatch();
  const socket = useSocket();

  const me = useSelector((s) => s.auth.user);
  const { users, rooms, activeChat, unread, search } = useSelector((s) => s.chat);

  const [roomName, setRoomName] = useState('');

  useEffect(() => {
    dispatch(fetchUsers());
    dispatch(fetchRooms());
  }, [dispatch]);

  useEffect(() => {
    if (!socket) return;

    const onReceive = (msg) => {
      if (!me) return;

      console.log('Received message in ChatPage:', msg);

      // Handle message from other users OR confirmation of own message
      if (msg.senderId._id !== me._id) {
        console.log('Adding message from other user');
        dispatch(addMessage(msg));
      } else if (msg.tempId) {
        console.log('Replacing temp message:', msg.tempId);
        // This is our own message coming back with real ID
        // Replace the temporary message with the real one, don't add it again
        dispatch(replaceTempMessage({ tempId: msg.tempId, realMessage: msg }));
      } else {
        console.log('Adding own message without tempId');
        // This shouldn't happen - our own messages should have tempId
        // But if it does, add it to prevent message loss
        dispatch(addMessage(msg));
      }

      if (msg.type === 'private') {
        const otherId = msg.senderId?._id === me._id ? msg.receiverId?._id : msg.senderId?._id;
        if (activeChat.type !== 'private' || activeChat.id !== otherId) {
          dispatch(incrementUnread(otherId));
        }
      }

      if (msg.type === 'group') {
        if (activeChat.type !== 'group' || activeChat.id !== msg.roomId) {
          dispatch(incrementUnread(msg.roomId));
        }
      }

      dispatch(fetchUsers());
    };

    const onStatusUpdated = (payload) => {
      dispatch(updateMessageStatus(payload));
    };

    socket.on('receiveMessage', onReceive);
    socket.on('statusUpdated', onStatusUpdated);
    return () => {
      socket.off('receiveMessage', onReceive);
      socket.off('statusUpdated', onStatusUpdated);
    };
  }, [socket, dispatch, me, activeChat]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search]);

  const openPrivate = (u) => {
    dispatch(setActiveChat({ type: 'private', id: u._id, title: u.username }));
  };

  const openRoom = (r) => {
    dispatch(setActiveChat({ type: 'group', id: r.roomId, title: r.name || r.roomId }));
    if (socket) socket.emit('joinRoom', r.roomId);
  };

  const onCreateRoom = async () => {
    const name = roomName.trim();
    if (!name) return;

    const roomId = name.toLowerCase().replace(/\s+/g, '-');
    const action = await dispatch(createRoom({ roomId, name }));
    if (action.meta.requestStatus === 'fulfilled') {
      setRoomName('');
      dispatch(fetchRooms());
    }
  };

  const refreshPresence = async () => {
    const res = await dispatch(fetchUsers());
    if (res.meta.requestStatus !== 'fulfilled') return;
    dispatch(setUsers(res.payload.users));
    // Also refresh current user data to get updated avatar
    dispatch(loadUser());
  };

  return (
    <div className="chatPage">
      <aside className="chatSide surface">
        <div className="chatSideTop">
          <div className="chatSideTitle">Chats</div>
          <button className="miniBtn" type="button" onClick={refreshPresence}>
            Refresh
          </button>
        </div>

        <input
          className="input"
          placeholder="Search users/messages…"
          value={search}
          onChange={(e) => dispatch(setSearch(e.target.value))}
        />

        <div className="section">
          <div className="sectionTitle">Users</div>
          <div className="list">
            {filteredUsers.map((u) => (
              <button
                key={u._id}
                type="button"
                className={activeChat.type === 'private' && activeChat.id === u._id ? 'row active' : 'row'}
                onClick={() => openPrivate(u)}
              >
                <div className={u.isOnline ? 'dot online' : 'dot'} />
                <div className="rowMain">
                  <div className="rowUserAvatar">
                    {u.avatar ? (
                      <img 
                        src={u.avatar.startsWith('http') ? u.avatar : `http://localhost:5001${u.avatar}`}
                        alt="Avatar" 
                        className="rowUserAvatarImage"
                      />
                    ) : (
                      <div className="rowUserAvatarFallback">
                        {(u.username || 'U')[0]?.toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="rowInfo">
                    <div className="rowTitle">{u.username}</div>
                    <div className="rowSub">{u.isOnline ? 'Online' : 'Offline'}</div>
                  </div>
                </div>
                {unread[u._id] ? <div className="badge">{unread[u._id]}</div> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="section">
          <div className="sectionTitle">Group Rooms</div>
          <div className="createRoom">
            <input
              className="input"
              placeholder="New room name"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
            />
            <button className="btn" type="button" onClick={onCreateRoom}>
              Create
            </button>
          </div>
          <div className="list">
            {rooms.map((r) => (
              <button
                key={r.roomId}
                type="button"
                className={activeChat.type === 'group' && activeChat.id === r.roomId ? 'row active' : 'row'}
                onClick={() => openRoom(r)}
              >
                <div className="roomIcon">#</div>
                <div className="rowMain">
                  <div className="rowTitle">{r.name || r.roomId}</div>
                  <div className="rowSub">Room ID: {r.roomId}</div>
                </div>
                {unread[r.roomId] ? <div className="badge">{unread[r.roomId]}</div> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="me">
          <div className="meTitle">Signed in as</div>
          <div className="meName">{me?.username}</div>
        </div>
      </aside>

      <div className="chatMain">
        <ChatWindow />
      </div>
    </div>
  );
}
