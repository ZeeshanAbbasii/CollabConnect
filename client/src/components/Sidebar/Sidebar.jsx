import './Sidebar.css';

import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function Sidebar() {
  const user = useSelector((s) => s.auth.user);

  return (
    <aside className="sidebar">
      <div className="sidebarHeader">
        <div className="sidebarMeta">
          <div className="sidebarName">{user?.username || ''}</div>
          <div className="sidebarRole">{user?.role || 'user'}</div>
        </div>
      </div>

      <nav className="sidebarNav">
        <NavLink className={({ isActive }) => (isActive ? 'navItem active' : 'navItem')} to="/dashboard">
          Dashboard
        </NavLink>
        <NavLink className={({ isActive }) => (isActive ? 'navItem active' : 'navItem')} to="/chat">
          Chat
        </NavLink>
        <NavLink className={({ isActive }) => (isActive ? 'navItem active' : 'navItem')} to="/documents">
          Documents
        </NavLink>
        <NavLink className={({ isActive }) => (isActive ? 'navItem active' : 'navItem')} to="/profile">
          Profile
        </NavLink>
        {user?.role === 'admin' ? (
          <NavLink className={({ isActive }) => (isActive ? 'navItem active' : 'navItem')} to="/admin">
            Admin
          </NavLink>
        ) : null}
      </nav>

      <div className="sidebarFooter">
      </div>
    </aside>
  );
}
