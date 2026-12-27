import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const CategoriesPage = () => {
  const { isAdminOrLibrarian } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await api.get('/categories');
      setCategories(res.data.categories || []);
    } catch (err) {
      console.error('Failed to load categories', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleOpenAdd = () => {
    setEditId(null);
    setName('');
    setDescription('');
    setError('');
    setSuccess('');
    setShowModal(true);
  };

  const handleOpenEdit = (cat) => {
    setEditId(cat._id);
    setName(cat.name);
    setDescription(cat.description || '');
    setError('');
    setSuccess('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editId) {
        await api.put(`/categories/${editId}`, { name, description });
        setSuccess('Category updated successfully!');
      } else {
        await api.post('/categories', { name, description });
        setSuccess('Category created successfully!');
      }
      setTimeout(() => {
        setShowModal(false);
        fetchCategories();
      }, 700);
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id, catName) => {
    if (!window.confirm(`Are you sure you want to delete category "${catName}"?`)) return;
    try {
      await api.delete(`/categories/${id}`);
      fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete category');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h1 style={{ fontSize: '24px', color: '#1e293b' }}>Book Categories</h1>
          <p style={{ color: '#64748b' }}>Organize library books into subject genres and classifications.</p>
        </div>
        {isAdminOrLibrarian && (
          <button onClick={handleOpenAdd} className="btn-primary">
            <i className="fa fa-plus"></i> Add Category
          </button>
        )}
      </div>

      <div className="table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <i className="fa fa-spinner fa-spin" style={{ color: '#2c7ad6', fontSize: '28px' }}></i>
            <p style={{ marginTop: '10px' }}>Loading categories...</p>
          </div>
        ) : categories.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
            No categories defined yet. Create your first category above!
          </p>
        ) : (
          <table className="custom-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Description</th>
                <th>Books Count</th>
                <th>Created Date</th>
                {isAdminOrLibrarian && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c._id}>
                  <td style={{ fontWeight: '600', color: '#1e293b' }}>{c.name}</td>
                  <td style={{ color: '#64748b' }}>{c.description || 'No description'}</td>
                  <td>
                    <span className="badge badge-info">{c.bookCount || 0} books</span>
                  </td>
                  <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                  {isAdminOrLibrarian && (
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleOpenEdit(c)}
                          className="btn-primary"
                          style={{ padding: '5px 10px', fontSize: '12px' }}
                        >
                          <i className="fa fa-pencil"></i>
                        </button>
                        <button
                          onClick={() => handleDelete(c._id, c.name)}
                          className="btn-danger"
                          style={{ padding: '5px 10px', fontSize: '12px' }}
                        >
                          <i className="fa fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editId ? 'Edit Category' : 'Create New Category'}</h3>
              <button onClick={() => setShowModal(false)} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {error && <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{error}</div>}
                {success && <div style={{ color: '#15803d', background: '#dcfce7', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{success}</div>}

                <div className="form-group">
                  <label>Category Name *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Computer Science, Literature, Fiction"
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief description of books in this classification"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editId ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoriesPage;
