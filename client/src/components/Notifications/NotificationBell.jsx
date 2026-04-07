import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import './NotificationBell.css';

import {
  fetchNotifications,
  markAllRead,
  markOneRead,
} from '../../store/notificationSlice';

function timeAgo(ts) {
  const delta = Date.now() - new Date(ts).getTime();
  const min = Math.floor(delta / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  return `${d}d ago`;
}

export default function NotificationBell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { notifications, unreadCount, loading } = useSelector((s) => s.notifications);

  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!loading && notifications.length === 0) {
      dispatch(fetchNotifications());
    }
  }, [dispatch, loading]);

  useEffect(() => {
    const onClick = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    };
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, []);

  const items = useMemo(() => notifications.slice(0, 8), [notifications]);

  const onMarkAll = async () => {
    await dispatch(markAllRead());
  };

  const onOpenItem = async (n) => {
    if (!n.isRead) {
      await dispatch(markOneRead(n._id));
    }

    setOpen(false);
    navigate(n.link || '/dashboard');
  };

  return (
    <div className="bellWrap" ref={wrapRef}>
      <button className="bellBtn" type="button" onClick={() => setOpen((v) => !v)}>
        <span className="bellIcon" aria-hidden>
          notifications
        </span>
        {unreadCount > 0 ? <span className="bellBadge">{unreadCount}</span> : null}
      </button>

      {open ? (
        <div className="bellDropdown surface">
          <div className="bellTop">
            <div className="bellTitle">Notifications</div>
            <button className="markAll" type="button" onClick={onMarkAll}>
              Mark all read
            </button>
          </div>

          <div className="bellList">
            {items.length === 0 ? (
              <div className="empty">No notifications</div>
            ) : (
              items.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  className={n.isRead ? 'bellItem' : 'bellItem unread'}
                  onClick={() => onOpenItem(n)}
                >
                  <div className="bellMsg">{n.message}</div>
                  <div className="bellMeta">{timeAgo(n.createdAt)}</div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
