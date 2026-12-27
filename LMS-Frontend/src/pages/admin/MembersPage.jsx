import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  Users,
  Search,
  UserCheck,
  UserX,
  KeyRound,
  Plus,
  ShieldAlert
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { PageTransition, PageHeader, EmptyState } from '../../components/common/MotionPrimitives';
import toast from 'react-hot-toast';

export const MembersPage = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'user'
  });

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/members', { params: { search } });
      if (res.data.success) {
        setMembers(res.data.data);
      }
    } catch {
      toast.error('Failed to load member records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [search]);

  const handleToggleStatus = async (id) => {
    try {
      const res = await api.patch(`/members/${id}/status`);
      if (res.data.success) {
        toast.success(res.data.message);
        fetchMembers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/members', formData);
      if (res.data.success) {
        toast.success('Member created successfully!');
        setIsAddOpen(false);
        setFormData({ name: '', email: '', password: '', phone: '', role: 'user' });
        fetchMembers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating member');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    try {
      const res = await api.post(`/members/${selectedMember._id}/reset-password`, { newPassword });
      if (res.data.success) {
        toast.success(res.data.message);
        setIsResetOpen(false);
        setNewPassword('');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    }
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Patron Administration"
        title="Member Management"
        subtitle="Manage patron accounts, digital reading activity, and credentials securely."
        actions={
          <button onClick={() => setIsAddOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4 text-[#E5A93B]" />
            <span>Add New Patron</span>
          </button>
        }
      />

      <div className="surface-card p-4 flex items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5E6E68]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patron by name, email, or Member ID..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="surface-card p-12 text-center text-xs text-[#5E6E68]">Loading patron roster...</div>
      ) : members.length === 0 ? (
        <EmptyState icon={Users} title="No Members Found" description="Try adjusting your search query." />
      ) : (
        <div className="table-shell">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-[#F7F8F4] border-b border-[#E2E8E4] uppercase font-bold text-[#172B24] text-[10px] tracking-wider">
                <tr>
                  <th className="py-4 px-6">Member ID</th>
                  <th className="py-4 px-4">Patron Name</th>
                  <th className="py-4 px-4">Contact Info</th>
                  <th className="py-4 px-4">Books Read</th>
                  <th className="py-4 px-4">Wishlist</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E4]/60">
                {members.map((m) => (
                  <tr key={m._id} className="hover:bg-[#F7F8F4]/50 transition-colors">
                    <td className="py-3 px-6 font-mono font-semibold text-emerald-800">{m.memberId}</td>
                    <td className="py-3 px-4 font-bold text-[#172B24]">{m.name}</td>
                    <td className="py-3 px-4">
                      <p>{m.email}</p>
                      <p className="text-[10px] text-slate-400">{m.phone || 'No phone'}</p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#174C3C]">{m.readingCount || 0}</td>
                    <td className="py-3 px-4 font-semibold text-emerald-700">
                      {m.wishlistCount || 0}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        m.status === 'active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedMember(m);
                            setIsResetOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                          title="Reset Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(m._id)}
                          className={`p-1.5 rounded-lg ${m.status === 'active' ? 'text-amber-600 hover:bg-amber-50' : 'text-emerald-600 hover:bg-emerald-50'}`}
                          title={m.status === 'active' ? 'Deactivate' : 'Activate'}
                        >
                          {m.status === 'active' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Register New Patron">
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Phone Number</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Temporary Password *</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="Min 6 characters"
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-4 py-2 border border-[#E2E8E4] rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#174C3C] text-white rounded-xl text-xs font-bold hover:bg-[#0F3328]"
            >
              Create Account
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal isOpen={isResetOpen} onClose={() => setIsResetOpen(false)} title={`Reset Password for ${selectedMember?.name}`}>
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#172B24] mb-1">Enter New Password *</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full px-3 py-2 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsResetOpen(false)}
              className="px-4 py-2 border border-[#E2E8E4] rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#174C3C] text-white rounded-xl text-xs font-bold hover:bg-[#0F3328]"
            >
              Confirm Reset
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
