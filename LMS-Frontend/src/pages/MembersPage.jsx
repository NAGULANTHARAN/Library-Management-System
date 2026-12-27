import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const MembersPage = () => {
  const { isAdminOrLibrarian } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    status: 'active'
  });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/members', { params });
      setMembers(res.data.members || []);
    } catch (err) {
      console.error('Failed to load members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchMembers();
  };

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      address: '',
      status: 'active'
    });
    setFormError('');
    setFormSuccess('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (member) => {
    setSelectedMember(member);
    setFormData({
      name: member.name,
      email: member.email,
      phone: member.phone,
      address: member.address || '',
      status: member.status
    });
    setFormError('');
    setFormSuccess('');
    setShowEditModal(true);
  };

  const handleOpenProfile = async (id) => {
    try {
      const res = await api.get(`/members/${id}`);
      setSelectedMember(res.data.member);
      setShowProfileModal(true);
    } catch (err) {
      alert('Failed to load member profile');
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.post('/members', formData);
      setFormSuccess('Member registered successfully!');
      setTimeout(() => {
        setShowAddModal(false);
        fetchMembers();
      }, 700);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to add member');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.put(`/members/${selectedMember._id}`, formData);
      setFormSuccess('Member updated successfully!');
      setTimeout(() => {
        setShowEditModal(false);
        fetchMembers();
      }, 700);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to update member');
    }
  };

  const handleDeleteMember = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete member "${name}"?`)) return;
    try {
      await api.delete(`/members/${id}`);
      fetchMembers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete member');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h1 style={{ fontSize: '24px', color: '#1e293b' }}>Member Management</h1>
          <p style={{ color: '#64748b' }}>Register patrons, track borrowings, memberships, and active status.</p>
        </div>
        {isAdminOrLibrarian && (
          <button onClick={handleOpenAdd} className="btn-primary">
            <i className="fa fa-user-plus"></i> Register Member
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div style={{ background: 'white', padding: '18px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', marginBottom: '20px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: '220px' }}>
            <input
              type="text"
              placeholder="Search by name, email, phone, Member ID..."
              className="form-control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ width: '180px' }}>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">
            <i className="fa fa-search"></i> Search
          </button>
        </form>
      </div>

      {/* Members Table */}
      <div className="table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <i className="fa fa-spinner fa-spin" style={{ color: '#2c7ad6', fontSize: '28px' }}></i>
            <p style={{ marginTop: '10px' }}>Loading members...</p>
          </div>
        ) : members.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
            No members found.
          </p>
        ) : (
          <table className="custom-table">
            <thead>
              <tr>
                <th>Member ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Active Issues</th>
                <th>Pending Fine</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m._id}>
                  <td style={{ fontWeight: 'bold', color: '#2c7ad6' }}>{m.memberId}</td>
                  <td style={{ fontWeight: '600' }}>{m.name}</td>
                  <td>{m.email}</td>
                  <td>{m.phone}</td>
                  <td>
                    <span className={`badge ${m.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                      {m.status.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-info">{m.activeIssuesCount || 0} books</span>
                  </td>
                  <td>
                    {m.pendingFineAmount > 0 ? (
                      <span className="badge badge-warning">${m.pendingFineAmount}</span>
                    ) : (
                      <span className="badge badge-success">$0</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleOpenProfile(m._id)}
                        className="btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '12px' }}
                        title="View Profile"
                      >
                        <i className="fa fa-user"></i>
                      </button>
                      {isAdminOrLibrarian && (
                        <>
                          <button
                            onClick={() => handleOpenEdit(m)}
                            className="btn-primary"
                            style={{ padding: '5px 10px', fontSize: '12px' }}
                            title="Edit"
                          >
                            <i className="fa fa-pencil"></i>
                          </button>
                          <button
                            onClick={() => handleDeleteMember(m._id, m.name)}
                            className="btn-danger"
                            style={{ padding: '5px 10px', fontSize: '12px' }}
                            title="Delete"
                          >
                            <i className="fa fa-trash"></i>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Register New Member</h3>
              <button onClick={() => setShowAddModal(false)} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                {formError && <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{formError}</div>}
                {formSuccess && <div style={{ color: '#15803d', background: '#dcfce7', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{formSuccess}</div>}

                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      required
                      className="form-control"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Membership Status</label>
                  <select
                    className="form-control"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Register</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Edit Member: {selectedMember?.name}</h3>
              <button onClick={() => setShowEditModal(false)} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                {formError && <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{formError}</div>}
                {formSuccess && <div style={{ color: '#15803d', background: '#dcfce7', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{formSuccess}</div>}

                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      required
                      className="form-control"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Membership Status</label>
                  <select
                    className="form-control"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Profile Modal */}
      {showProfileModal && selectedMember && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3>Member Profile: {selectedMember.name}</h3>
              <button onClick={() => setShowProfileModal(false)} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', background: '#f8fafc', padding: '15px', borderRadius: '6px', marginBottom: '20px' }}>
                <div><strong>Member ID:</strong> {selectedMember.memberId}</div>
                <div><strong>Email:</strong> {selectedMember.email}</div>
                <div><strong>Phone:</strong> {selectedMember.phone}</div>
                <div><strong>Status:</strong> <span className={`badge ${selectedMember.status === 'active' ? 'badge-success' : 'badge-danger'}`}>{selectedMember.status}</span></div>
                <div><strong>Address:</strong> {selectedMember.address || 'N/A'}</div>
                <div><strong>Joined:</strong> {new Date(selectedMember.createdAt).toLocaleDateString()}</div>
              </div>

              <h4 style={{ fontSize: '16px', color: '#1e293b', marginBottom: '10px' }}>Currently Borrowed Books</h4>
              {selectedMember.activeIssues?.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '13px' }}>No active borrowings.</p>
              ) : (
                <ul style={{ paddingLeft: '20px', fontSize: '14px', marginBottom: '20px' }}>
                  {selectedMember.activeIssues?.map((iss) => (
                    <li key={iss._id} style={{ marginBottom: '6px' }}>
                      <strong>{iss.book?.title}</strong> - Due: {new Date(iss.dueDate).toLocaleDateString()}
                    </li>
                  ))}
                </ul>
              )}

              <h4 style={{ fontSize: '16px', color: '#1e293b', marginBottom: '10px' }}>Fines Record</h4>
              {selectedMember.fines?.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '13px' }}>No fine records found.</p>
              ) : (
                <ul style={{ paddingLeft: '20px', fontSize: '14px' }}>
                  {selectedMember.fines?.map((f) => (
                    <li key={f._id} style={{ marginBottom: '6px' }}>
                      Amount: ${f.amount} ({f.status}) - {f.overdueDays} days overdue
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowProfileModal(false)} className="btn-secondary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MembersPage;
