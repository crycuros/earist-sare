import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { TableSkeleton } from '../../components/Skeleton';
import {
  CheckSquare,
  Search,
  CheckCircle2,
  XCircle,
  Archive,
  Download,
  AlertTriangle,
  AlertCircle,
  Clock,
  Filter,
  Eye,
  FileText
} from 'lucide-react';

export default function ResourceModeration({ setSelectedResourceId, setCurrentView }) {
  const [resources, setResources] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');

  // Reject Modal
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (searchQuery.trim()) params.append('q', searchQuery.trim());

      const [resData, repData] = await Promise.all([
        api.get(`/admin/moderation?${params.toString()}`),
        api.get('/admin/reports')
      ]);

      setResources(resData.resources || []);
      setReports(repData.reports || []);
    } catch (err) {
      setError(err.message || 'Failed to load moderation queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [statusFilter, searchQuery]);

  const handleUpdateStatus = async (id, status, reason = null) => {
    try {
      const res = await api.put(`/admin/moderation/${id}`, {
        status,
        rejection_reason: reason
      });
      setSuccessMsg(res.message);
      setRejectingId(null);
      setRejectReason('');
      loadData();
    } catch (err) {
      setError(err.message || 'Moderation action failed.');
    }
  };

  const handleReportAction = async (reportId, status) => {
    try {
      const res = await api.put(`/admin/reports/${reportId}`, { status });
      setSuccessMsg(res.message);
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to update report.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 border-t-4 border-t-brand-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-brand-700 uppercase tracking-wider font-bold">
            Module 02 • Administration Suite
          </div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">Academic Resource Moderation</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review uploaded materials, vet academic authenticity, approve or reject submissions, and triage peer reports.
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
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Reported Resources Notification (if any) */}
      {reports.filter(r => r.status === 'pending').length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center space-x-2 text-rose-900 font-bold text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>Active Student Content Reports Requiring Triage ({reports.filter(r => r.status === 'pending').length})</span>
          </div>
          <div className="divide-y divide-rose-200/60 max-h-48 overflow-y-auto">
            {reports.filter(r => r.status === 'pending').map((rep) => (
              <div key={rep.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">Resource: "{rep.resource_title}"</div>
                  <div className="text-slate-600 mt-0.5">
                    <strong>Report Reason:</strong> {rep.reason} (reported by {rep.reporter_name})
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleUpdateStatus(rep.resource_id, 'rejected', `Triage Report: ${rep.reason}`)}
                    className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-semibold"
                  >
                    Reject Material
                  </button>
                  <button
                    onClick={() => handleReportAction(rep.id, 'dismissed')}
                    className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-[11px] font-semibold"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, description, or uploader..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-700"
          />
        </div>

        {/* Status filter tabs */}
        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg">
          {[
            { id: 'pending', label: 'Pending', icon: Clock },
            { id: 'approved', label: 'Approved', icon: CheckCircle2 },
            { id: 'rejected', label: 'Rejected', icon: XCircle },
            { id: '', label: 'All Statuses', icon: Filter },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center space-x-1 transition-colors ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Resources Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : resources.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No academic resources in this moderation queue.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Resource Specifications</th>
                  <th className="py-3 px-4">Subject & Category</th>
                  <th className="py-3 px-4">Contributor</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date Uploaded</th>
                  <th className="py-3 px-4 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {resources.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 max-w-sm">
                      <div className="font-bold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{item.description}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-1">
                        File: {item.original_filename} ({(item.file_size_bytes / 1024).toFixed(1)} KB)
                      </div>
                      {item.rejection_reason && (
                        <div className="text-[10px] text-rose-700 mt-1 bg-rose-50 p-1 rounded border border-rose-200">
                          Rejection Reason: {item.rejection_reason}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800 font-semibold text-[11px] inline-block">
                        {item.subject_code}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.category_name}</div>
                      <div className="text-[10px] text-brand-800 font-bold font-heading mt-0.5">
                        {item.course || 'All Programs'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{item.uploader_name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{item.uploader_student_id || item.uploader_email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        item.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      {item.status !== 'approved' && (
                        <button
                          onClick={() => handleUpdateStatus(item.id, 'approved')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition-colors"
                          title="Approve resource to public catalog"
                        >
                          Approve
                        </button>
                      )}

                      {item.status !== 'rejected' && (
                        <button
                          onClick={() => {
                            setRejectingId(item.id);
                            setRejectReason('');
                          }}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-semibold transition-colors"
                          title="Reject resource with feedback"
                        >
                          Reject
                        </button>
                      )}

                      {item.status === 'approved' && (
                        <button
                          onClick={() => handleUpdateStatus(item.id, 'archived')}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors"
                          title="Archive"
                        >
                          Archive
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectingId && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Provide Rejection Reason</h3>
            <p className="text-xs text-slate-600">
              This note will be visible to the student in their "My Uploads" dashboard explaining why this material cannot be approved.
            </p>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Unclear handwritten notes, missing answers to practice set, copyright infringement..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-brand-700 focus:outline-none"
            />
            <div className="flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setRejectingId(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus(rejectingId, 'rejected', rejectReason)}
                className="px-4 py-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-md font-semibold transition-colors"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
