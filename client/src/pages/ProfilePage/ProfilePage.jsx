import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import './ProfilePage.css';

import { updateProfile, loadUser } from '../../store/authSlice';
import { showToast } from '../../store/notificationSlice';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user, loading } = useSelector((s) => s.auth);

  const [username, setUsername] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [deleteAvatar, setDeleteAvatar] = useState(false);

  useEffect(() => {
    setUsername(user?.username || '');
  }, [user]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setDeleteAvatar(false);
    }
  };

  const handleCameraClick = () => {
    // Trigger file input click
    document.getElementById('profilePicInput').click();
  };

  const handleDeleteAvatar = async () => {
    console.log('Delete avatar clicked');
    setSelectedFile(null);
    setDeleteAvatar(true);
  
    // Immediately delete the avatar
    const formData = new FormData();
    formData.append('username', username.trim());
    formData.append('deleteAvatar', 'true');
  
    console.log('Sending delete request with FormData:', {
      username: username.trim(),
      deleteAvatar: 'true'
    });
  
    const action = await dispatch(updateProfile(formData));
    console.log('Delete action result:', action);
  
    if (action.meta.requestStatus === 'fulfilled') {
      console.log('Delete successful');
      dispatch(showToast({ variant: 'success', title: 'Deleted', message: 'Profile picture deleted' }));
      setDeleteAvatar(false);
      // Refresh user data to get updated avatar
      dispatch(loadUser());
    } else {
      console.log('Delete failed:', action.error);
      dispatch(showToast({ variant: 'error', title: 'Failed', message: action.error?.message || 'Failed to delete profile picture' }));
      setDeleteAvatar(false);
    }
  };

  const handleChangeAvatar = () => {
    // Create a temporary file input if it doesn't exist
    const fileInput = document.getElementById('profilePicInput');
    if (fileInput) {
      fileInput.click();
    } else {
      // Fallback: create and trigger file input
      const tempInput = document.createElement('input');
      tempInput.type = 'file';
      tempInput.accept = 'image/*';
      tempInput.onchange = handleFileSelect;
      tempInput.click();
    }
  };

  const onSave = async () => {
    if (!username.trim()) {
      dispatch(showToast({ variant: 'error', title: 'Invalid', message: 'Username is required' }));
      return;
    }

    const formData = new FormData();
    formData.append('username', username.trim());
    
    if (selectedFile) {
      formData.append('avatar', selectedFile);
    }

    const action = await dispatch(updateProfile(formData));
    if (action.meta.requestStatus === 'fulfilled') {
      dispatch(showToast({ variant: 'success', title: 'Saved', message: 'Profile updated' }));
      setSelectedFile(null);
      // Refresh user data to get updated avatar
      dispatch(loadUser());
    } else {
      dispatch(showToast({ variant: 'error', title: 'Failed', message: action.error.message }));
    }
  };

  return (
    <div className="profile">
      <div className="profileCard surface">
        <div className="profileTop">
          <div className="avatarContainer">
            {user?.avatar && !deleteAvatar ? (
              <img 
                src={user.avatar.startsWith('http') ? user.avatar : `http://localhost:5001${user.avatar}`}
                alt="Avatar" 
                className="avatarImage"
              />
            ) : (
              <button className="cameraBtn" onClick={handleCameraClick}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M23 19C23 20.1046 22.1046 21 21 21H3C1.89543 21 1 20.1046 1 19V8C1 6.89543 1.89543 6 3 6H7L9 4H15L17 6H21C22.1046 6 23 6.89543 23 8V19Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  <circle cx="12" cy="13" r="3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </button>
            )}
          </div>
          <div>
            <div className="pName">{user?.username}</div>
            <div className="pEmail">{user?.email}</div>
            <div className="pJoined">Joined: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</div>
          </div>
        </div>

        <div className="form">
          <label className="field">
            <span>Username</span>
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>

          {/* Hidden file input - always present */}
          <input 
            id="profilePicInput"
            type="file" 
            className="hiddenInput" 
            accept="image/*"
            onChange={handleFileSelect} 
          />

          {/* Profile Picture Section */}
          {user?.avatar && !deleteAvatar ? (
            <div className="profileActions">
              <span>Profile Picture</span>
              <div className="profileButtons">
                <button className="changeBtn" type="button" onClick={handleChangeAvatar}>
                  Change Profile Picture
                </button>
                <button className="deleteBtn" type="button" onClick={handleDeleteAvatar}>
                  Delete Profile Picture
                </button>
              </div>
            </div>
          ) : null}

          <button className="btn" type="button" onClick={onSave} disabled={loading}>
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
