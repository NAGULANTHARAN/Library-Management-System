import React, { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import {
  Plus,
  Search,
  Filter,
  Grid,
  List,
  Edit2,
  Trash2,
  DownloadCloud,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Star,
  ExternalLink,
  History,
  CheckCircle2,
  AlertCircle,
  XCircle,
  RefreshCw,
  Hash,
  Globe,
  ShieldCheck
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { BookCard } from '../../components/books/BookCard';
import { PageTransition, PageHeader } from '../../components/common/MotionPrimitives';
import { ACCESS_META } from '../../utils/accessHelpers';
import toast from 'react-hot-toast';

export const BookManagementPage = () => {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table'); // table | grid
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [availability, setAvailability] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [inspectBook, setInspectBook] = useState(null);
  const [currentBook, setCurrentBook] = useState(null);

  // Import tabs: 'search' | 'isbn' | 'bulk'
  const [importTab, setImportTab] = useState('search');

  // External Book Preview & Search state
  const [externalSearchQuery, setExternalSearchQuery] = useState('');
  const [externalResults, setExternalResults] = useState([]);
  const [externalSearching, setExternalSearching] = useState(false);
  const [selectedExternalBook, setSelectedExternalBook] = useState(null);
  const [importCopies, setImportCopies] = useState(3);
  const [importShelf, setImportShelf] = useState('Shelf B-2');

  // ISBN direct import
  const [isbnInput, setIsbnInput] = useState('');
  const [isbnImporting, setIsbnImporting] = useState(false);

  // Bulk import state
  const [bulkQuery, setBulkQuery] = useState('');
  const [bulkLimit, setBulkLimit] = useState(30);
  const [activeJob, setActiveJob] = useState(null);
  const [jobPolling, setJobPolling] = useState(false);
  const [importHistoryList, setImportHistoryList] = useState([]);
  const pollTimerRef = useRef(null);

  // Manual Form
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    author: '',
    isbn: '',
    isbn10: '',
    isbn13: '',
    publisher: '',
    publishedDate: '',
    categoryName: 'General',
    category: '',
    language: 'en',
    numberOfPages: 0,
    description: '',
    coverImage: '',
    totalCopies: 1,
    shelfLocation: 'Shelf A-1'
  });

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/books', {
        params: {
          search,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          availability: availability !== 'all' ? availability : undefined,
          page,
          limit: 12
        }
      });
      if (res.data.success) {
        setBooks(res.data.data);
        setTotalPages(res.data.totalPages);
      }
    } catch {
      toast.error('Failed to load books catalog');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch {}
  };

  const fetchImportHistory = async () => {
    try {
      const res = await api.get('/books/import/history');
      if (res.data.success) {
        setImportHistoryList(res.data.data);
      }
    } catch {}
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [search, selectedCategory, availability, page]);

  // Clean up background polling on unmount
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  // Poll active bulk import job progress
  const startJobPolling = (jobId) => {
    setJobPolling(true);
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);

    pollTimerRef.current = setInterval(async () => {
      try {
        const res = await api.get(`/books/import/jobs/${jobId}`);
        if (res.data.success) {
          const job = res.data.data;
          setActiveJob(job);
          if (['completed', 'failed', 'cancelled'].includes(job.status)) {
            clearInterval(pollTimerRef.current);
            setJobPolling(false);
            if (job.status === 'completed') {
              toast.success(`Import complete! Inserted: ${job.insertedCount}, Updated: ${job.updatedCount}, Skipped: ${job.skippedCount}`);
            } else if (job.status === 'cancelled') {
              toast('Import job cancelled');
            } else {
              toast.error('Import job finished with errors');
            }
            fetchBooks();
            fetchImportHistory();
          }
        }
      } catch {
        clearInterval(pollTimerRef.current);
        setJobPolling(false);
      }
    }, 1500);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/books', formData);
      if (res.data.success) {
        toast.success('Book created successfully!');
        setIsAddOpen(false);
        fetchBooks();
        resetForm();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating book');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/books/${currentBook._id}`, formData);
      if (res.data.success) {
        toast.success('Book updated successfully!');
        setIsEditOpen(false);
        fetchBooks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating book');
    }
  };

  const handleDeleteBook = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      const res = await api.delete(`/books/${id}`);
      if (res.data.success) {
        toast.success('Book deleted successfully');
        fetchBooks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete book');
    }
  };

  // Preview & Search across Dual Providers
  const handleExternalSearch = async (e) => {
    e.preventDefault();
    if (!externalSearchQuery.trim()) return;
    setExternalSearching(true);
    try {
      const res = await api.get('/external-books/search', {
        params: { query: externalSearchQuery, source: 'all' }
      });
      if (res.data.success) {
        setExternalResults(res.data.data);
      }
    } catch {
      toast.error('External API search error');
    } finally {
      setExternalSearching(false);
    }
  };

  // Import single book from search preview
  const handleImportBook = async (extBook) => {
    try {
      const payload = {
        ...extBook,
        totalCopies: parseInt(importCopies, 10) || 3,
        shelfLocation: importShelf || 'Shelf B-2'
      };

      const res = await api.post('/books/import', payload);
      if (res.data.success) {
        toast.success(`Book ${res.data.status} in MongoDB Atlas (${res.data.data?.bookId || ''})!`);
        setSelectedExternalBook(null);
        setIsImportOpen(false);
        fetchBooks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to import book');
    }
  };

  // Import specifically by ISBN
  const handleIsbnImport = async (e) => {
    e.preventDefault();
    if (!isbnInput.trim()) return;
    setIsbnImporting(true);
    try {
      const res = await api.post('/books/import/isbn', {
        isbn: isbnInput.trim(),
        totalCopies: parseInt(importCopies, 10) || 3,
        shelfLocation: importShelf || 'Shelf B-2'
      });
      if (res.data.success) {
        toast.success(`Book "${res.data.data.title}" ${res.data.status} by ISBN!`);
        setIsbnInput('');
        setIsImportOpen(false);
        fetchBooks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to import by ISBN');
    } finally {
      setIsbnImporting(false);
    }
  };

  // Start automated bulk import background job
  const handleStartBulkImport = async (e) => {
    e.preventDefault();
    if (!bulkQuery.trim()) return;

    try {
      const res = await api.post('/books/import/bulk', {
        query: bulkQuery.trim(),
        limit: parseInt(bulkLimit, 10) || 30
      });
      if (res.data.success) {
        toast.success(`Bulk import job queued: ${res.data.jobId}`);
        setActiveJob(res.data.data);
        startJobPolling(res.data.jobId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to queue bulk import');
    }
  };

  // Cancel running job
  const handleCancelJob = async (jobId) => {
    try {
      await api.post(`/books/import/jobs/${jobId}/cancel`);
      toast('Cancellation request sent');
    } catch {
      toast.error('Failed to cancel job');
    }
  };

  const openEditModal = (book) => {
    setCurrentBook(book);
    setFormData({
      title: book.title,
      subtitle: book.subtitle || '',
      author: book.author,
      isbn: book.isbn || '',
      isbn10: book.isbn10 || '',
      isbn13: book.isbn13 || '',
      publisher: book.publisher || '',
      publishedDate: book.publishedDate || '',
      categoryName: book.categoryName || 'General',
      category: book.category?._id || '',
      language: book.language || 'en',
      numberOfPages: book.numberOfPages || 0,
      description: book.description || '',
      coverImage: book.coverImage || '',
      totalCopies: book.totalCopies,
      shelfLocation: book.shelfLocation || 'Shelf A-1'
    });
    setIsEditOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      subtitle: '',
      author: '',
      isbn: '',
      isbn10: '',
      isbn13: '',
      publisher: '',
      publishedDate: '',
      categoryName: 'General',
      category: '',
      language: 'en',
      numberOfPages: 0,
      description: '',
      coverImage: '',
      totalCopies: 1,
      shelfLocation: 'Shelf A-1'
    });
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Catalog Inventory"
        title="Book Management"
        subtitle="Manage catalog holdings, preview external sources, deduplicate records, and bulk import into MongoDB Atlas."
        actions={
          <>
            <button
              onClick={() => {
                fetchImportHistory();
                setIsHistoryOpen(true);
              }}
              className="btn-secondary"
              title="View Import History"
            >
              <History className="w-4 h-4 text-[#5E6E68]" />
              <span className="hidden sm:inline">Import History</span>
            </button>

            <button
              onClick={() => setIsImportOpen(true)}
              className="btn-secondary border-[#257A63]/30 bg-emerald-50/70 text-[#143D30]"
            >
              <DownloadCloud className="w-4 h-4 text-[#257A63]" />
              <span>Import Online Books</span>
            </button>

            <button
              onClick={() => {
                resetForm();
                setIsAddOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="w-4 h-4 text-[#E5A93B]" />
              <span>Add New Book</span>
            </button>
          </>
        }
      />

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-[#E2E8E4] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, author, or ISBN..."
              className="w-full pl-10 pr-4 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] focus:ring-2 focus:ring-[#2D8C72] outline-none"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] focus:ring-2 focus:ring-[#2D8C72] outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>

          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] focus:ring-2 focus:ring-[#2D8C72] outline-none"
          >
            <option value="all">All Digital Access</option>
            <option value="available">Readable Online</option>
          </select>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 bg-[#F7F8F4] p-1 rounded-2xl border border-[#E2E8E4]">
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-xl transition-all ${viewMode === 'table' ? 'bg-white shadow-sm text-[#174C3C]' : 'text-slate-400'}`}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-[#174C3C]' : 'text-slate-400'}`}
          >
            <Grid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area: Table vs Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-3xl border border-[#E2E8E4]">
          Loading books catalog from MongoDB Atlas...
        </div>
      ) : books.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-[#E2E8E4]">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#172B24]">No Books Found</h3>
          <p className="text-xs text-slate-500 mt-1">Try adjusting your filters or import books from Open Library.</p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-3xl border border-[#E2E8E4] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-[#F7F8F4] border-b border-[#E2E8E4] uppercase font-bold text-[#172B24] text-[10px] tracking-wider">
                <tr>
                  <th className="py-4 px-6">Book</th>
                  <th className="py-4 px-4">Book ID</th>
                  <th className="py-4 px-4">Category</th>
                  <th className="py-4 px-4">Formats & Rights</th>
                  <th className="py-4 px-4">Sources</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E4]/60">
                {books.map((b) => (
                  <tr key={b._id} className="hover:bg-[#F7F8F4]/50 transition-colors">
                    <td className="py-3 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-14 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                          {b.coverImage || b.thumbnailImage ? (
                            <img src={b.coverImage || b.thumbnailImage} alt={b.title} className="w-full h-full object-cover" />
                          ) : (
                            <BookOpen className="w-4 h-4 m-auto text-slate-400 mt-5" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-[#172B24] line-clamp-1">{b.title}</p>
                          <p className="text-[11px] text-slate-400">{b.author}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-emerald-800">{b.bookId}</td>
                    <td className="py-3 px-4">{b.categoryName || 'General'}</td>
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap gap-1">
                          {ACCESS_META[b.accessType] ? (
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${ACCESS_META[b.accessType].pillClass}`}>
                              {ACCESS_META[b.accessType].label}
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {b.accessType || 'UNKNOWN'}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(b.formats) && b.formats.length > 0 ? (
                            b.formats.map((f, idx) => (
                              <span
                                key={idx}
                                className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold"
                              >
                                {f.type}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-slate-400">No digital formats</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {(b.sourceProviders && b.sourceProviders.length > 0 ? b.sourceProviders : [b.externalDataSource || 'manual']).map((src, i) => (
                          <span
                            key={i}
                            className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold ${
                              src === 'google_books' ? 'bg-blue-50 text-blue-700' :
                              src === 'open_library' ? 'bg-amber-50 text-amber-800' :
                              src === 'dual_api' ? 'bg-emerald-50 text-emerald-800' :
                              'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {src.replace('_', ' ')}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          b.isReadable
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {b.isReadable ? 'Readable' : 'Catalog Only'}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setInspectBook(b)}
                          className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"
                          title="Inspect Copyright & Formats"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(b)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-[#174C3C]"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteBook(b._id, b.title)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {books.map((b) => (
            <div key={b._id} className="relative group">
              <BookCard book={b} />
              <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setInspectBook(b)}
                  className="p-1.5 rounded-full bg-white text-emerald-700 shadow-md hover:bg-emerald-50"
                  title="Inspect Copyright & Formats"
                >
                  <ShieldCheck className="w-3 h-3" />
                </button>
                <button
                  onClick={() => openEditModal(b)}
                  className="p-1.5 rounded-full bg-white text-slate-700 shadow-md hover:text-[#174C3C]"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
                <button
                  onClick={() => handleDeleteBook(b._id, b.title)}
                  className="p-1.5 rounded-full bg-white text-red-600 shadow-md hover:bg-red-50"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white px-6 py-3 rounded-2xl border border-[#E2E8E4]">
          <span className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-xl border border-[#E2E8E4] disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-xl border border-[#E2E8E4] disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Dual API Import Modal */}
      <Modal
        isOpen={isImportOpen}
        onClose={() => {
          setIsImportOpen(false);
          setSelectedExternalBook(null);
        }}
        title="Open Library Book Integration"
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          {/* Import Navigation Tabs */}
          <div className="flex items-center gap-2 border-b border-[#E2E8E4] pb-2">
            <button
              onClick={() => setImportTab('search')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                importTab === 'search' ? 'bg-[#174C3C] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Search & Preview
            </button>
            <button
              onClick={() => setImportTab('isbn')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                importTab === 'isbn' ? 'bg-[#174C3C] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Import by ISBN
            </button>
            <button
              onClick={() => setImportTab('bulk')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                importTab === 'bulk' ? 'bg-[#174C3C] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Automated Bulk Import
            </button>
          </div>

          {/* Tab 1: Search & Preview */}
          {importTab === 'search' && (
            <div className="space-y-4">
              <form onSubmit={handleExternalSearch} className="flex gap-2">
                <input
                  type="text"
                  value={externalSearchQuery}
                  onChange={(e) => setExternalSearchQuery(e.target.value)}
                  placeholder="Search Open Library (e.g. 'Computer Science', 'Atomic Habits')..."
                  className="flex-1 px-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] focus:ring-2 focus:ring-[#2D8C72] outline-none"
                />
                <button
                  type="submit"
                  disabled={externalSearching}
                  className="px-5 py-2.5 bg-[#174C3C] text-white rounded-2xl text-xs font-bold hover:bg-[#0F3328] disabled:opacity-60 flex items-center gap-2"
                >
                  {externalSearching && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{externalSearching ? 'Querying APIs...' : 'Search'}</span>
                </button>
              </form>

              <div className="max-h-80 overflow-y-auto divide-y divide-[#E2E8E4]/60 pr-1">
                {externalResults.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    Enter a title, author, or subject to search Open Library with live deduplication.
                  </p>
                ) : (
                  externalResults.map((book) => (
                    <div key={book.externalId || book.isbn} className="py-3 flex items-start justify-between gap-4 hover:bg-[#F7F8F4]/40 p-2 rounded-xl">
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-16 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0 shadow-sm">
                          {book.coverImage ? (
                            <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                          ) : (
                            <BookOpen className="w-5 h-5 m-auto text-slate-400 mt-5" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-xs text-[#172B24]">{book.title}</p>
                          <p className="text-[11px] text-slate-500">{book.author}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-50 font-bold text-amber-800">
                              Open Library
                            </span>
                            {book.isbn && (
                              <span className="text-[10px] font-mono text-slate-400">ISBN: {book.isbn}</span>
                            )}
                            {book.numberOfPages > 0 && (
                              <span className="text-[10px] text-slate-400">{book.numberOfPages}p</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div>
                        {book.isImported ? (
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                            In Catalog ({book.importedBookId})
                          </span>
                        ) : (
                          <button
                            onClick={() => setSelectedExternalBook(book)}
                            className="px-3 py-1.5 bg-[#2D8C72] hover:bg-[#174C3C] text-white text-xs font-bold rounded-xl shadow-sm transition-all"
                          >
                            Preview & Import
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {selectedExternalBook && (
                <div className="mt-4 p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
                  <h4 className="text-xs font-bold text-[#174C3C]">
                    Importing to MongoDB Atlas: "{selectedExternalBook.title}"
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Copies to Stock</label>
                      <input
                        type="number"
                        min="0"
                        value={importCopies}
                        onChange={(e) => setImportCopies(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#E2E8E4] rounded-xl text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Shelf Location</label>
                      <input
                        type="text"
                        value={importShelf}
                        onChange={(e) => setImportShelf(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#E2E8E4] rounded-xl text-xs outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      onClick={() => setSelectedExternalBook(null)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleImportBook(selectedExternalBook)}
                      className="px-4 py-1.5 bg-[#174C3C] text-white text-xs font-bold rounded-xl hover:bg-[#0F3328]"
                    >
                      Confirm MongoDB Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Import by ISBN */}
          {importTab === 'isbn' && (
            <form onSubmit={handleIsbnImport} className="space-y-4 py-2">
              <p className="text-xs text-slate-600 leading-relaxed">
                Provide an ISBN-10 or ISBN-13. The system will query Open Library, validate the checksum, normalize formats, and upsert a deduplicated record into MongoDB Atlas.
              </p>

              <div>
                <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-1.5">
                  ISBN Number (10 or 13 digits)
                </label>
                <div className="relative">
                  <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={isbnInput}
                    onChange={(e) => setIsbnInput(e.target.value)}
                    placeholder="e.g. 9780132350884 or 0132350882"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] font-mono outline-none focus:ring-2 focus:ring-[#2D8C72]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#172B24] mb-1">Total Copies</label>
                  <input
                    type="number"
                    min="0"
                    value={importCopies}
                    onChange={(e) => setImportCopies(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172B24] mb-1">Shelf Location</label>
                  <input
                    type="text"
                    value={importShelf}
                    onChange={(e) => setImportShelf(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isbnImporting}
                className="w-full py-3 bg-[#174C3C] text-white rounded-2xl text-xs font-bold hover:bg-[#0F3328] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isbnImporting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{isbnImporting ? 'Syncing Providers...' : 'Fetch & Save to MongoDB'}</span>
              </button>
            </form>
          )}

          {/* Tab 3: Automated Bulk Import */}
          {importTab === 'bulk' && (
            <div className="space-y-4 py-2">
              <p className="text-xs text-slate-600 leading-relaxed">
                Asynchronous background worker pulls batch records from both providers, validates and deduplicates them concurrently, and writes directly into your MongoDB Atlas cluster.
              </p>

              <form onSubmit={handleStartBulkImport} className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Subject / Keyword Query</label>
                    <input
                      type="text"
                      required
                      value={bulkQuery}
                      onChange={(e) => setBulkQuery(e.target.value)}
                      placeholder="e.g. 'Artificial Intelligence', 'Data Science', 'Physics'"
                      className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Record Limit</label>
                    <input
                      type="number"
                      min="5"
                      max="200"
                      value={bulkLimit}
                      onChange={(e) => setBulkLimit(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={jobPolling}
                  className="w-full py-2.5 bg-[#174C3C] text-white rounded-xl text-xs font-bold hover:bg-[#0F3328] disabled:opacity-60"
                >
                  {jobPolling ? 'Background Worker Active...' : 'Launch Automated Bulk Import'}
                </button>
              </form>

              {/* Live Job Progress Display */}
              {activeJob && (
                <div className="p-4 bg-slate-50 border border-[#E2E8E4] rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-slate-400">Job: {activeJob.jobId}</span>
                      <h4 className="text-xs font-bold text-[#172B24]">Query: "{activeJob.query}"</h4>
                    </div>
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                      activeJob.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                      activeJob.status === 'in_progress' ? 'bg-blue-100 text-blue-800 animate-pulse' :
                      activeJob.status === 'cancelled' ? 'bg-slate-200 text-slate-700' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {activeJob.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 bg-white rounded-xl border border-[#E2E8E4]">
                      <span className="text-[10px] text-slate-400 block">Inserted</span>
                      <span className="font-bold text-emerald-700 text-sm">{activeJob.insertedCount || 0}</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-[#E2E8E4]">
                      <span className="text-[10px] text-slate-400 block">Updated</span>
                      <span className="font-bold text-blue-700 text-sm">{activeJob.updatedCount || 0}</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-[#E2E8E4]">
                      <span className="text-[10px] text-slate-400 block">Duplicates</span>
                      <span className="font-bold text-amber-700 text-sm">{activeJob.skippedCount || 0}</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-[#E2E8E4]">
                      <span className="text-[10px] text-slate-400 block">Failed</span>
                      <span className="font-bold text-red-600 text-sm">{activeJob.failedCount || 0}</span>
                    </div>
                  </div>

                  {activeJob.status === 'in_progress' && (
                    <button
                      onClick={() => handleCancelJob(activeJob.jobId)}
                      className="text-xs text-red-600 hover:underline font-bold"
                    >
                      Cancel Job
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* Import History Modal */}
      <Modal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        title="Background Import Jobs History"
        maxWidth="max-w-3xl"
      >
        <div className="max-h-96 overflow-y-auto divide-y divide-[#E2E8E4]/60">
          {importHistoryList.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No background jobs executed yet.</p>
          ) : (
            importHistoryList.map((job) => (
              <div key={job._id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#172B24]">"{job.query}"</span>
                    <span className="font-mono text-[10px] text-slate-400">({job.jobId})</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {new Date(job.createdAt).toLocaleString()} • Requested: {job.totalRequested}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right text-[11px]">
                    <span className="text-emerald-700 font-bold">+{job.insertedCount}</span> new •{' '}
                    <span className="text-blue-700 font-bold">~{job.updatedCount}</span> merged •{' '}
                    <span className="text-amber-700 font-bold">={job.skippedCount}</span> dup
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    job.status === 'completed' ? 'bg-emerald-50 text-emerald-800' :
                    job.status === 'failed' ? 'bg-red-50 text-red-800' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {job.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Add Book Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add New Book to Catalog">
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Book Title *</label>
              <input
                type="text"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Author *</label>
              <input
                type="text"
                name="author"
                required
                value={formData.author}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">ISBN</label>
              <input
                type="text"
                name="isbn"
                value={formData.isbn}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Category</label>
              <input
                type="text"
                name="categoryName"
                value={formData.categoryName}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Publisher</label>
              <input
                type="text"
                name="publisher"
                value={formData.publisher}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Total Copies *</label>
              <input
                type="number"
                name="totalCopies"
                min="0"
                required
                value={formData.totalCopies}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Shelf Location</label>
              <input
                type="text"
                name="shelfLocation"
                value={formData.shelfLocation}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Page Count</label>
              <input
                type="number"
                name="numberOfPages"
                value={formData.numberOfPages}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Cover Image URL</label>
            <input
              type="url"
              name="coverImage"
              value={formData.coverImage}
              onChange={handleInputChange}
              placeholder="https://..."
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Description</label>
            <textarea
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleInputChange}
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-4 py-2 border border-[#E2E8E4] rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#174C3C] text-white rounded-xl text-xs font-bold hover:bg-[#0F3328]"
            >
              Create Book
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Book Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Book Details">
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Book Title *</label>
              <input
                type="text"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Author *</label>
              <input
                type="text"
                name="author"
                required
                value={formData.author}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Total Copies</label>
              <input
                type="number"
                name="totalCopies"
                min="0"
                required
                value={formData.totalCopies}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Shelf Location</label>
              <input
                type="text"
                name="shelfLocation"
                value={formData.shelfLocation}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172B24] mb-1">Category</label>
              <input
                type="text"
                name="categoryName"
                value={formData.categoryName}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Cover Image URL</label>
            <input
              type="url"
              name="coverImage"
              value={formData.coverImage}
              onChange={handleInputChange}
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Description</label>
            <textarea
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleInputChange}
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#2D8C72]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsEditOpen(false)}
              className="px-4 py-2 border border-[#E2E8E4] rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#174C3C] text-white rounded-xl text-xs font-bold hover:bg-[#0F3328]"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin-Only Copyright, License, Source & Formats Inspector */}
      <Modal
        isOpen={Boolean(inspectBook)}
        onClose={() => setInspectBook(null)}
        title="Admin: Copyright, License & Format Verification"
        maxWidth="max-w-2xl"
      >
        {inspectBook && (
          <div className="space-y-4 text-xs text-slate-600">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8E4] pb-3">
              <div>
                <h3 className="text-base font-bold font-editorial text-[#172B24]">{inspectBook.title}</h3>
                <p className="text-xs text-slate-500">{inspectBook.author}</p>
              </div>
              <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F7F8F4] border border-[#E2E8E4] text-[#174C3C]">
                {inspectBook.bookId}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-[#F7F8F4] border border-[#E2E8E4]">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Published</span>
                <p className="font-bold text-[#172B24] mt-0.5">{inspectBook.publicationYear || inspectBook.publishedDate || 'Classic'}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Language</span>
                <p className="font-bold text-[#172B24] mt-0.5 uppercase">{inspectBook.language || 'en'}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Access Type</span>
                <p className="font-bold text-emerald-800 mt-0.5">{inspectBook.accessType || 'UNKNOWN'}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Source</span>
                <p className="font-bold text-[#172B24] mt-0.5 capitalize">{(inspectBook.source || 'manual').replace(/_/g, ' ')}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-[#E2E8E4] space-y-1.5">
              <h4 className="font-bold text-[#172B24] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2D8C72]" />
                <span>Copyright & Source Attribution</span>
              </h4>
              <p><strong className="text-[#172B24]">Status:</strong> {inspectBook.copyrightStatus || 'N/A'}</p>
              <p>
                <strong className="text-[#172B24]">License:</strong>{' '}
                {inspectBook.licenseUrl ? (
                  <a href={inspectBook.licenseUrl} target="_blank" rel="noreferrer" className="text-[#2D8C72] hover:underline font-semibold">
                    {inspectBook.license || inspectBook.licenseUrl}
                  </a>
                ) : (inspectBook.license || 'N/A')}
              </p>
              <p>
                <strong className="text-[#172B24]">Permitted Territories:</strong>{' '}
                {Array.isArray(inspectBook.permittedTerritories) && inspectBook.permittedTerritories.length > 0
                  ? inspectBook.permittedTerritories.join(', ')
                  : 'None'}
              </p>
              {inspectBook.sourceUrl && (
                <p>
                  <strong className="text-[#172B24]">Original Source:</strong>{' '}
                  <a href={inspectBook.sourceUrl} target="_blank" rel="noreferrer" className="text-[#2D8C72] hover:underline inline-flex items-center gap-1">
                    <span>{inspectBook.sourceUrl}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
              )}
            </div>

            <div className="p-4 rounded-2xl border border-[#E2E8E4] space-y-2">
              <h4 className="font-bold text-[#172B24]">Verified Digital Formats</h4>
              {Array.isArray(inspectBook.formats) && inspectBook.formats.length > 0 ? (
                <div className="space-y-2">
                  {inspectBook.formats.map((fmt, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#F7F8F4] border border-[#E2E8E4]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono uppercase font-bold px-2 py-0.5 rounded bg-white border border-[#E2E8E4] text-[#174C3C]">
                          {fmt.type}
                        </span>
                        <span className="text-[11px] truncate text-slate-500">{fmt.mimeType}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${fmt.canRead ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                          {fmt.canRead ? 'Readable' : 'No Read'}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${fmt.canDownload ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-600'}`}>
                          {fmt.canDownload ? 'Downloadable' : 'Read Only'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400">No verified digital formats attached.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
};
