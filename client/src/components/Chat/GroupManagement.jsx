import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import './GroupManagement.css';

import {
  getRoomMembers,
  addRoomMember,
  removeRoomMember,
  updateRoomMemberRole,
  setRoomMembers,
  clearRoomMembers,
} from '../../store/chatSlice';
import { showToast } from '../../store/notificationSlice';

export default function GroupManagement({ roomId, onClose }) {
  const dispatch = useDispatch();
  const { users, roomMembers } = useSelector((s) => s.chat);
  const me = useSelector((s) => s.auth.user);

  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);

  const roomData = roomMembers[roomId] || { members: [], userRole: '' };
  const { members, userRole } = roomData;

  const isAdmin = userRole === 'admin';

  useEffect(() => {
    if (roomId) {
      dispatch(getRoomMembers(roomId));
    }

    return () => {
      if (roomId) {
        dispatch(clearRoomMembers(roomId));
      }
    };
  }, [dispatch, roomId]);

  const handleAddMember = async () => {
    if (!selectedUserId) return;

    setLoading(true);
    try {
      await dispatch(addRoomMember({ roomId, userId: selectedUserId })).unwrap();
      dispatch(showToast({ variant: 'success', title: 'Member added', message: 'User added to group successfully' }));
      setSelectedUserId('');
      // Refresh members list
      dispatch(getRoomMembers(roomId));
    } catch (error) {
      dispatch(showToast({ variant: 'error', title: 'Failed to add member', message: error.message || 'Something went wrong' }));
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;

    setLoading(true);
    try {
      await dispatch(removeRoomMember({ roomId, userId })).unwrap();
      dispatch(showToast({ variant: 'success', title: 'Member removed', message: 'User removed from group successfully' }));
      // Refresh members list
      dispatch(getRoomMembers(roomId));
    } catch (error) {
      dispatch(showToast({ variant: 'error', title: 'Failed to remove member', message: error.message || 'Something went wrong' }));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (userId, newRole) => {
    setLoading(true);
    try {
      await dispatch(updateRoomMemberRole({ roomId, userId, role: newRole })).unwrap();
      dispatch(showToast({ variant: 'success', title: 'Role updated', message: 'Member role updated successfully' }));
      // Refresh members list
      dispatch(getRoomMembers(roomId));
    } catch (error) {
      dispatch(showToast({ variant: 'error', title: 'Failed to update role', message: error.message || 'Something went wrong' }));
    } finally {
      setLoading(false);
    }
  };

  const availableUsers = users.filter(user => 
    !members.some(member => member._id === user._id)
  );

  return (
    <div className="groupManagement surface">
      <div className="groupManagementHeader">
        <h3>Group Management</h3>
        <button className="closeBtn" onClick={onClose}>×</button>
      </div>

      <div className="groupManagementContent">
        {isAdmin && (
          <div className="addMemberSection">
            <h4>Add Member</h4>
            <div className="addMemberForm">
              <select
                className="input"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                disabled={loading}
              >
                <option value="">Select a user...</option>
                {availableUsers.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.username} ({user.email})
                  </option>
                ))}
              </select>
              <button
                className="btn"
                onClick={handleAddMember}
                disabled={!selectedUserId || loading}
              >
                {loading ? 'Adding...' : 'Add Member'}
              </button>
            </div>
          </div>
        )}

        <div className="membersSection">
          <h4>Members ({members.length})</h4>
          <div className="membersList">
            {members.map((member) => (
              <div key={member._id} className="memberRow">
                <div className="memberInfo">
                  <div className={member.isOnline ? 'dot online' : 'dot'} />
                  <div className="memberAvatar">
                    {member.avatar ? (
                      <img 
                        src={member.avatar.startsWith('http') ? member.avatar : `http://localhost:5001${member.avatar}`}
                        alt="Avatar" 
                        className="memberAvatarImage"
                      />
                    ) : (
                      <div className="memberAvatarFallback">
                        {(member.username || 'U')[0]?.toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="memberDetails">
                    <div className="memberName">{member.username}</div>
                    <div className="memberRole">{member.roomRole || 'member'}</div>
                    <div className="memberStatus">{member.isOnline ? 'Online' : 'Offline'}</div>
                  </div>
                </div>
                
                {isAdmin && member._id !== me._id && (
                  <div className="memberActions">
                    <select
                      className="miniSelect"
                      value={member.roomRole || 'member'}
                      onChange={(e) => handleUpdateRole(member._id, e.target.value)}
                      disabled={loading}
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      className="dangerBtn"
                      onClick={() => handleRemoveMember(member._id)}
                      disabled={loading}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {!isAdmin && (
          <div className="nonAdminNotice">
            <p>Only group admins can manage members and roles.</p>
          </div>
        )}
      </div>
    </div>
  );
}
