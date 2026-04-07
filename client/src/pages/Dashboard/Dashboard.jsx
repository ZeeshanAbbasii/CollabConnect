import './Dashboard.css';

import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function Dashboard() {
  const user = useSelector((s) => s.auth.user);

  return (
    <div className="dash">
      <div className="dashTop surface">
        <div>
          <div className="dashTitle">
          <span>Welcome, {user?.username}</span>
        </div>
          <div className="dashSub">Chat, collaborate on documents, and share files in real-time.</div>
        </div>
        <div className="dashActions">
          <Link className="btn" to="/chat">
            Open Chat
          </Link>
          <Link className="btn secondary" to="/documents">
            Documents
          </Link>
        </div>
      </div>

      <div className="dashGrid">
        <Link className="dashCard surface" to="/chat">
          <div className="dashCardTitle">Real-time Chat</div>
          <div className="dashCardBody">Private and group conversations with typing indicators and read status.</div>
        </Link>
        <Link className="dashCard surface" to="/documents">
          <div className="dashCardTitle">Documents</div>
          <div className="dashCardBody">Collaborate on documents with live updates and collaborators.</div>
        </Link>
        <Link className="dashCard surface" to="/files">
          <div className="dashCardTitle">File Sharing</div>
          <div className="dashCardBody">Upload and share files with room members, with instant updates.</div>
        </Link>
        <Link className="dashCard surface" to="/profile">
          <div className="dashCardTitle">Profile</div>
          <div className="dashCardBody">Update your username and avatar URL.</div>
        </Link>
      </div>
    </div>
  );
}
