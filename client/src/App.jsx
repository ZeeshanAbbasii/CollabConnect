import { Navigate, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useDispatch } from 'react-redux';

import './App.css';

import Navbar from './components/Navbar/Navbar';
import Sidebar from './components/Sidebar/Sidebar';

import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import Dashboard from './pages/Dashboard/Dashboard';
import ChatPage from './pages/ChatPage/ChatPage';
import DocumentsPage from './pages/DocumentsPage/DocumentsPage';
import ProfilePage from './pages/ProfilePage/ProfilePage';
import AdminPage from './pages/AdminPage/AdminPage';

import useSocket from './hooks/useSocket';
import useAuth from './hooks/useAuth';
import { addMessage, updateMessageStatus } from './store/chatSlice';
import { addIncomingNotification, showToast } from './store/notificationSlice';

function ToastHost() {
  const items = useSelector((s) => s.notifications.toasts);
  return (
    <div className="toastHost">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.variant}`}>
          <div className="toastTitle">{t.title}</div>
          <div className="toastMessage">{t.message}</div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const dispatch = useDispatch();
  const socket = useSocket();
  useAuth(); // Auto-load user when token exists
  const token = localStorage.getItem('token');
  const user = useSelector((s) => s.auth.user);

  useEffect(() => {
    if (!socket) return;

    const onReceiveMessage = (msg) => {
      dispatch(addMessage(msg));
    };

    const onStatusUpdated = (payload) => {
      dispatch(updateMessageStatus(payload));
    };

    const onNotify = (notification) => {
      dispatch(addIncomingNotification(notification));
      dispatch(
        showToast({
          variant: 'info',
          title: 'Notification',
          message: notification.message,
        })
      );
    };

    socket.on('receiveMessage', onReceiveMessage);
    socket.on('statusUpdated', onStatusUpdated);
    socket.on('notify', onNotify);

    return () => {
      socket.off('receiveMessage', onReceiveMessage);
      socket.off('statusUpdated', onStatusUpdated);
      socket.off('notify', onNotify);
    };
  }, [dispatch, socket]);

  const layout = Boolean(token && user);

  return (
    <div className="appRoot">
      <ToastHost />
      {layout ? (
        <>
          <Navbar />
          <div className="appShell">
            <Sidebar />
            <main className="appMain">
              <Routes>
                <Route element={<ProtectedRoute />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/chat" element={<ChatPage />} />
                  <Route path="/documents" element={<DocumentsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/admin" element={<AdminPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </main>
          </div>
        </>
      ) : (
        <div className="authShell">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      )}
    </div>
  );
}
