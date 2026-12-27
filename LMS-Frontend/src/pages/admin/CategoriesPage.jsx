import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Tags, Plus, Edit2, Trash2 } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { PageTransition, PageHeader } from '../../components/common/MotionPrimitives';
import toast from 'react-hot-toast';

export const CategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', icon: 'BookOpen' });

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await api.get('/categories');
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await api.put(`/categories/${editingCategory._id}`, formData);
        toast.success('Category updated successfully');
      } else {
        await api.post('/categories', formData);
        toast.success('Category created successfully');
      }
      setIsModalOpen(false);
      setEditingCategory(null);
      setFormData({ name: '', description: '', icon: 'BookOpen' });
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    try {
      const res = await api.delete(`/categories/${id}`);
      if (res.data.success) {
        toast.success('Category deleted');
        fetchCategories();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete category');
    }
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Taxonomy"
        title="Category Classifications"
        subtitle="Organize library catalog holdings into subject classifications."
        actions={
          <button
            onClick={() => {
              setEditingCategory(null);
              setFormData({ name: '', description: '', icon: 'BookOpen' });
              setIsModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4 text-[#E5A93B]" />
            <span>Add Category</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {categories.map((c) => (
          <div key={c._id} className="bg-white p-5 rounded-3xl border border-[#E2E8E4] shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                  {c.bookCount || 0} Books
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingCategory(c);
                      setFormData({ name: c.name, description: c.description || '', icon: c.icon || 'BookOpen' });
                      setIsModalOpen(true);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(c._id, c.name)}
                    className="p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <h3 className="font-editorial text-lg font-bold text-[#172B24]">{c.name}</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{c.description || 'No description provided.'}</p>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Create Category'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Category Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Description</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-[#E2E8E4] rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#174C3C] text-white rounded-xl text-xs font-bold"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
