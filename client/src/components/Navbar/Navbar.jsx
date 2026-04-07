import './Navbar.css';

import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';

import { logoutUser } from '../../store/authSlice';
import NotificationBell from '../Notifications/NotificationBell';

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);

  const onLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbarLeft">
        <Link to="/dashboard" className="brand">
          CollabConnect
        </Link>
      </div>

      <div className="navbarRight">
        {/* <NotificationBell /> */}

        <Link className="profileMini" to="/profile">
          {user?.avatar ? (
            <img 
              src={user.avatar.startsWith('http') ? user.avatar : `http://localhost:5001${user.avatar}`}
              alt="Profile" 
              className="navbarAvatar"
            />
          ) : (
            <span className="miniAvatar">{(user?.username || 'U')[0].toUpperCase()}</span>
          )}
        </Link>

        <button className="navBtn danger" onClick={onLogout} type="button">
          Logout
        </button>
      </div>
    </header>
  );
}
