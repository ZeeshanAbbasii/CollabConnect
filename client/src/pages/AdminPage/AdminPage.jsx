import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import './AdminPage.css';

import api from '../../utils/api';
import { showToast } from '../../store/notificationSlice';

export default function AdminPage() {
  const dispatch = useDispatch();
  const me = useSelector((s) => s.auth.user);

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [s, u] = await Promise.all([
        api.get('/api/admin/stats'),
        api.get('/api/admin/users', { params: { page: 1, limit: 50, search } }),
      ]);
      setStats(s.data);
      setUsers(u.data.users);
    } catch (err) {
      dispatch(showToast({ variant: 'error', title: 'Admin error', message: err.message }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onDelete = async (id) => {
    const ok = window.confirm('Delete this user?');
    if (!ok) return;

    try {
      await api.delete(`/api/admin/users/${id}`);
      dispatch(showToast({ variant: 'success', title: 'Deleted', message: 'User removed' }));
      await load();
    } catch (err) {
      dispatch(showToast({ variant: 'error', title: 'Failed', message: err.message }));
    }
  };

  const cards = useMemo(() => {
    if (!stats) return [];
    return [
      { label: 'Total Users', value: stats.totalUsers },
      { label: 'Messages', value: stats.totalMessages },
      { label: 'Documents', value: stats.totalDocuments },
      { label: 'Files', value: stats.totalFiles },
      { label: 'Online Now', value: stats.onlineUsers },
    ];
  }, [stats]);

  if (me?.role !== 'admin') {
    return (
      <div className="admin surface">
        <div className="adminTitle">Admin</div>
        <div className="adminSub">You do not have access to this page.</div>
      </div>
    );
  }

  return (
    <div className="admin">
      <div className="adminTop">
        <div>
          <div className="adminTitle">Admin Dashboard</div>
          <div className="adminSub">System overview and user management</div>
        </div>
        <div className="adminSearch">
          <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users" />
          <button className="btn" type="button" onClick={load} disabled={loading}>
            {loading ? 'Loading…' : 'Search'}
          </button>
        </div>
      </div>

      <div className="statsGrid">
        {cards.map((c) => (
          <div key={c.label} className="statCard surface">
            <div className="statValue">{c.value}</div>
            <div className="statLabel">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="users surface">
        <div className="usersTitle">Users</div>
        <div className="tableWrap">
          <table className="table">
            <thead>
              <tr>
                <th>Avatar</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, idx) => (
                <tr key={u._id} className={idx % 2 === 0 ? 'even' : 'odd'}>
                  <td>
                    <div className="tAvatar">{(u.username || 'U')[0].toUpperCase()}</div>
                  </td>
                  <td>{u.username}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                  <td>
                    <button className="mini danger" type="button" onClick={() => onDelete(u._id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
