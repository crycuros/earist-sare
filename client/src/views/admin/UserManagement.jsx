import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { TableSkeleton } from '../../components/Skeleton';
import {
  Users,
  Search,
  ShieldCheck,
  GraduationCap,
  CheckCircle,
  XCircle,
  Trash2,
  AlertCircle,
  Filter
} from 'lucide-react';

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append('q', searchQuery.trim());
      if (roleFilter) params.append('role', roleFilter);
      if (statusFilter) params.append('status', statusFilter);

      const res = await api.get(`/admin/users?${params.toString()}`);
      setUsers(res.users || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, roleFilter, statusFilter]);

  const handleStatusChange = async (userId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'deactivated' : 'active';
    try {
      const res = await api.put(`/admin/users/${userId}/status`, { status: newStatus });
      setSuccessMsg(res.message);
      loadUsers();
    } catch (err) {
      setError(err.message || 'Failed to update user status.');
    }
  };

  const handleRoleChange = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'student' : 'admin';
    if (!confirm(`Are you sure you want to change this user's role to ${newRole.toUpperCase()}?`)) return;
    try {
      const res = await api.put(`/admin/users/${userId}/role`, { role: newRole });
      setSuccessMsg(res.message);
      loadUsers();
    } catch (err) {
      setError(err.message || 'Failed to update role.');
    }
  };

  const handleDeleteUser = async (userId, name) => {
    if (!confirm(`Permanently delete account for "${name}"? This action cannot be undone.`)) return;
    try {
      const res = await api.delete(`/admin/users/${userId}`);
      setSuccessMsg(res.message);
      loadUsers();
    } catch (err) {
      setError(err.message || 'Failed to delete user.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Module Title */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 border-t-4 border-t-brand-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-brand-700 uppercase tracking-wider font-bold">
            Module 01 • Administration Suite
          </div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">Student & User Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage user accounts, assign role permissions, and control platform access.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student ID, name, or email..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-700"
          />
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="text-xs py-2 px-3 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-brand-700"
          >
            <option value="">All Roles</option>
            <option value="student">Students</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs py-2 px-3 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-brand-700"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : users.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No user accounts match the current query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Student ID / Email</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Course & Year</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-slate-900">{u.student_id || 'ADMIN-N/A'}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {u.full_name}
                        {isSelf && <span className="ml-1.5 text-[10px] bg-slate-200 text-slate-700 px-1 py-0.5 rounded font-bold">You</span>}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div>{u.course_department || 'General'}</div>
                        {u.year_level && <div className="text-[11px] text-slate-400">Year {u.year_level}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => !isSelf && handleRoleChange(u.id, u.role)}
                          disabled={isSelf}
                          className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors ${
                            u.role === 'admin'
                              ? 'bg-gold-100 text-brand-900 hover:bg-gold-200'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          } ${isSelf ? 'cursor-default' : 'cursor-pointer'}`}
                          title={isSelf ? 'Cannot change own role' : 'Click to toggle role'}
                        >
                          {u.role === 'admin' ? <ShieldCheck className="w-3 h-3" /> : <GraduationCap className="w-3 h-3" />}
                          <span>{u.role}</span>
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => !isSelf && handleStatusChange(u.id, u.status)}
                          disabled={isSelf}
                          className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors ${
                            u.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                          } ${isSelf ? 'cursor-default' : 'cursor-pointer'}`}
                          title={isSelf ? 'Cannot deactivate self' : 'Click to toggle status'}
                        >
                          {u.status === 'active' ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          <span>{u.status}</span>
                        </button>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!isSelf && (
                          <button
                            onClick={() => handleDeleteUser(u.id, u.full_name)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors"
                            title="Delete User"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
