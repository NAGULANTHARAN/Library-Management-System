import React, { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ProfilePage = () => {
  const { user, updateUserProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileError('');
    try {
      const res = await api.put('/auth/profile', { name });
      updateUserProfile(res.data.user);
      setProfileMsg('Profile information updated successfully!');
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwError('');

    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await api.put('/auth/change-password', { currentPassword, newPassword });
      setPwMsg('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err.response?.data?.message || 'Password update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '25px' }}>
        <h1 style={{ fontSize: '24px', color: '#1e293b' }}>My Account Profile & Security</h1>
        <p style={{ color: '#64748b' }}>Manage your account settings, update contact details, and change password.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '25px' }}>
        {/* Profile Card */}
        <div style={{ background: 'white', padding: '25px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <h3 style={{ fontSize: '18px', color: '#1e293b', marginBottom: '15px' }}>Profile Information</h3>
          {profileMsg && <div style={{ color: '#15803d', background: '#dcfce7', padding: '8px', borderRadius: '4px', marginBottom: '12px', fontSize: '14px' }}>{profileMsg}</div>}
          {profileError && <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '12px', fontSize: '14px' }}>{profileError}</div>}

          <form onSubmit={handleUpdateProfile}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="text"
                disabled
                className="form-control"
                style={{ background: '#f1f5f9', cursor: 'not-allowed' }}
                value={user?.email || ''}
              />
            </div>
            <div className="form-group">
              <label>Assigned Role</label>
              <input
                type="text"
                disabled
                className="form-control"
                style={{ background: '#f1f5f9', cursor: 'not-allowed' }}
                value={user?.role?.toUpperCase() || ''}
              />
            </div>
            <button type="submit" className="btn-primary" style={{ marginTop: '10px' }}>
              Save Profile Changes
            </button>
          </form>
        </div>

        {/* Change Password Card */}
        <div style={{ background: 'white', padding: '25px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <h3 style={{ fontSize: '18px', color: '#1e293b', marginBottom: '15px' }}>Change Password</h3>
          {pwMsg && <div style={{ color: '#15803d', background: '#dcfce7', padding: '8px', borderRadius: '4px', marginBottom: '12px', fontSize: '14px' }}>{pwMsg}</div>}
          {pwError && <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '12px', fontSize: '14px' }}>{pwError}</div>}

          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label>Current Password</label>
              <input
                type="password"
                required
                className="form-control"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                required
                className="form-control"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Confirm New Password</label>
              <input
                type="password"
                required
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary" style={{ marginTop: '10px' }}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
