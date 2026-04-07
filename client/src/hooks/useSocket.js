import { useEffect, useMemo } from 'react';
import { io } from 'socket.io-client';
import { useSelector } from 'react-redux';

let socketSingleton = null;

export default function useSocket() {
  const userId = useSelector((s) => s.auth.user?._id);

  const socket = useMemo(() => {
    if (!socketSingleton) {
      socketSingleton = io(process.env.REACT_APP_SOCKET_URL, {
        transports: ['websocket', 'polling'],
        autoConnect: false,
      });
    }

    return socketSingleton;
  }, []);

  useEffect(() => {
    if (!socket) return;

    if (userId) {
      socket.io.opts.query = { userId };
      socket.connect();
    }

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return () => {
      if (socket.connected) socket.disconnect();
    };
  }, [socket, userId]);

  return socket;
}
