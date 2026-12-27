import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const BooksPage = () => {
  const { isAdminOrLibrarian } = useAuth();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [formData, setFormData] = useState({
    isbn: '',
    title: '',
    author: '',
    publisher: '',
    publicationYear: new Date().getFullYear(),
    category: '',
    totalCopies: 1,
    availableCopies: 1,
    rackLocation: 'A-1',
    description: '',
    coverImage: ''
  });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;
      if (availabilityFilter) params.available = availabilityFilter;

      const res = await api.get('/books', { params });
      setBooks(res.data.books || []);
    } catch (err) {
      console.error('Failed to load books:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.categories || []);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [categoryFilter, availabilityFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBooks();
  };

  const handleOpenAdd = () => {
    setFormData({
      isbn: '',
      title: '',
      author: '',
      publisher: '',
      publicationYear: new Date().getFullYear(),
      category: categories[0]?._id || '',
      totalCopies: 5,
      availableCopies: 5,
      rackLocation: 'Shelf A',
      description: '',
      coverImage: ''
    });
    setFormError('');
    setFormSuccess('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (book) => {
    setSelectedBook(book);
    setFormData({
      isbn: book.isbn,
      title: book.title,
      author: book.author,
      publisher: book.publisher || '',
      publicationYear: book.publicationYear || new Date().getFullYear(),
      category: book.category?._id || book.category,
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
      rackLocation: book.rackLocation || 'Shelf A',
      description: book.description || '',
      coverImage: book.coverImage || ''
    });
    setFormError('');
    setFormSuccess('');
    setShowEditModal(true);
  };

  const handleOpenDetails = (book) => {
    setSelectedBook(book);
    setShowDetailsModal(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.post('/books', formData);
      setFormSuccess('Book added successfully!');
      setTimeout(() => {
        setShowAddModal(false);
        fetchBooks();
      }, 800);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to add book');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await api.put(`/books/${selectedBook._id}`, formData);
      setFormSuccess('Book updated successfully!');
      setTimeout(() => {
        setShowEditModal(false);
        fetchBooks();
      }, 800);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to update book');
    }
  };

  const handleDeleteBook = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await api.delete(`/books/${id}`);
      fetchBooks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete book');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h1 style={{ fontSize: '24px', color: '#1e293b' }}>Book Catalog & Inventory</h1>
          <p style={{ color: '#64748b' }}>Search, filter, manage book stocks and catalog entries.</p>
        </div>
        {isAdminOrLibrarian && (
          <button onClick={handleOpenAdd} className="btn-primary">
            <i className="fa fa-plus"></i> Add New Book
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div style={{ background: 'white', padding: '18px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', marginBottom: '20px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: '220px' }}>
            <input
              type="text"
              placeholder="Search by title, author, ISBN..."
              className="form-control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ width: '200px' }}>
            <select
              className="form-control"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div style={{ width: '180px' }}>
            <select
              className="form-control"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
            >
              <option value="">All Availability</option>
              <option value="true">Available Now</option>
              <option value="false">Out of Stock</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">
            <i className="fa fa-search"></i> Search
          </button>
        </form>
      </div>

      {/* Books Table */}
      <div className="table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <i className="fa fa-spinner fa-spin" style={{ color: '#2c7ad6', fontSize: '28px' }}></i>
            <p style={{ marginTop: '10px' }}>Loading catalog...</p>
          </div>
        ) : books.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
            No books found matching your search criteria.
          </p>
        ) : (
          <table className="custom-table">
            <thead>
              <tr>
                <th>ISBN</th>
                <th>Title</th>
                <th>Author</th>
                <th>Category</th>
                <th>Available / Total</th>
                <th>Rack</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b._id}>
                  <td style={{ fontFamily: 'monospace', fontSize: '13px' }}>{b.isbn}</td>
                  <td style={{ fontWeight: '600' }}>{b.title}</td>
                  <td>{b.author}</td>
                  <td>
                    <span className="badge badge-info">{b.category?.name || 'General'}</span>
                  </td>
                  <td>
                    <span className={`badge ${b.availableCopies > 0 ? 'badge-success' : 'badge-danger'}`}>
                      {b.availableCopies} / {b.totalCopies}
                    </span>
                  </td>
                  <td>{b.rackLocation || 'A-1'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleOpenDetails(b)}
                        className="btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '12px' }}
                        title="View Details"
                      >
                        <i className="fa fa-eye"></i>
                      </button>
                      {isAdminOrLibrarian && (
                        <>
                          <button
                            onClick={() => handleOpenEdit(b)}
                            className="btn-primary"
                            style={{ padding: '5px 10px', fontSize: '12px' }}
                            title="Edit"
                          >
                            <i className="fa fa-pencil"></i>
                          </button>
                          <button
                            onClick={() => handleDeleteBook(b._id, b.title)}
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

      {/* Add Book Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Add New Book to Inventory</h3>
              <button onClick={() => setShowAddModal(false)} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                {formError && <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{formError}</div>}
                {formSuccess && <div style={{ color: '#15803d', background: '#dcfce7', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{formSuccess}</div>}

                <div className="form-group">
                  <label>ISBN Number *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={formData.isbn}
                    onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Book Title *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Author *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      value={formData.author}
                      onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Category *</label>
                    <select
                      className="form-control"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    >
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Publisher</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.publisher}
                      onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Publication Year</label>
                    <input
                      type="number"
                      className="form-control"
                      value={formData.publicationYear}
                      onChange={(e) => setFormData({ ...formData, publicationYear: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Rack Location</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.rackLocation}
                      onChange={(e) => setFormData({ ...formData, rackLocation: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Total Copies *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="form-control"
                      value={formData.totalCopies}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 1;
                        setFormData({ ...formData, totalCopies: val, availableCopies: val });
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Available Copies *</label>
                    <input
                      type="number"
                      min="0"
                      max={formData.totalCopies}
                      required
                      className="form-control"
                      value={formData.availableCopies}
                      onChange={(e) => setFormData({ ...formData, availableCopies: parseInt(e.target.value, 10) || 0 })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Description / Summary</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Book</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Book Modal */}
      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Edit Book: {selectedBook?.title}</h3>
              <button onClick={() => setShowEditModal(false)} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                {formError && <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{formError}</div>}
                {formSuccess && <div style={{ color: '#15803d', background: '#dcfce7', padding: '8px', borderRadius: '4px', marginBottom: '12px' }}>{formSuccess}</div>}

                <div className="form-group">
                  <label>ISBN Number *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={formData.isbn}
                    onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Book Title *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Author *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      value={formData.author}
                      onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Category *</label>
                    <select
                      className="form-control"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    >
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Total Copies *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="form-control"
                      value={formData.totalCopies}
                      onChange={(e) => setFormData({ ...formData, totalCopies: parseInt(e.target.value, 10) || 1 })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Available Copies *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      className="form-control"
                      value={formData.availableCopies}
                      onChange={(e) => setFormData({ ...formData, availableCopies: parseInt(e.target.value, 10) || 0 })}
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Update Book</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Book Details Modal */}
      {showDetailsModal && selectedBook && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{selectedBook.title}</h3>
              <button onClick={() => setShowDetailsModal(false)} style={{ border: 'none', background: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ color: '#475569', fontStyle: 'italic', marginBottom: '15px' }}>
                By {selectedBook.author} ({selectedBook.publicationYear || 'N/A'})
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '14px', marginBottom: '15px' }}>
                <div><strong>ISBN:</strong> {selectedBook.isbn}</div>
                <div><strong>Category:</strong> {selectedBook.category?.name || 'General'}</div>
                <div><strong>Publisher:</strong> {selectedBook.publisher || 'N/A'}</div>
                <div><strong>Rack Location:</strong> {selectedBook.rackLocation || 'A-1'}</div>
                <div><strong>Available:</strong> {selectedBook.availableCopies} copies</div>
                <div><strong>Total Owned:</strong> {selectedBook.totalCopies} copies</div>
              </div>
              <div>
                <strong>Description:</strong>
                <p style={{ marginTop: '5px', fontSize: '14px', color: '#475569' }}>
                  {selectedBook.description || 'No detailed description provided for this catalog entry.'}
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowDetailsModal(false)} className="btn-secondary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BooksPage;
