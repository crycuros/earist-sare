import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  Activity,
  Download,
  Users,
  CheckSquare,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Shield,
  Layers,
  FileText
} from 'lucide-react';

export default function SystemMonitoring() {
  const [metrics, setMetrics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (actionFilter) params.append('action', actionFilter);
      params.append('limit', '100');

      const [metricsRes, logsRes] = await Promise.all([
        api.get('/admin/monitoring/metrics'),
        api.get(`/admin/monitoring/activity-logs?${params.toString()}`)
      ]);
      setMetrics(metricsRes);
      setLogs(logsRes.logs || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch monitoring telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [actionFilter]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-brand-800 uppercase tracking-wider font-bold">
            Module 04 • Administration Suite
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">System & Platform Monitoring</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time audit telemetry, user session activities, download velocity, and system health status.
          </p>
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center space-x-1 px-3 py-1.5 border border-slate-300 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Registered</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{metrics?.totalStudents || 0}</div>
          <div className="text-[10px] text-slate-400 mt-0.5 font-mono">{metrics?.totalAdmins || 0} Administrator(s)</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Catalog Resources</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{metrics?.approvedResources || 0}</div>
          <div className="text-[10px] text-amber-600 mt-0.5 font-mono">{metrics?.pendingResources || 0} Pending Verification</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Platform Downloads</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">{metrics?.totalDownloads || 0}</div>
          <div className="text-[10px] text-slate-400 mt-0.5 font-mono">Logged to download_records</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Community Reviews</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{metrics?.totalReviews || 0}</div>
          <div className="text-[10px] text-slate-400 mt-0.5 font-mono">5-star rating scale</div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Activity className="w-4 h-4 text-brand-700" />
              <span>System Activity Audit Logs</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Chronological log of student logins, resource submissions, moderations, and downloads.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="text-xs py-1.5 px-2.5 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-brand-700 font-mono"
            >
              <option value="">All Event Actions</option>
              <option value="LOGIN">LOGIN</option>
              <option value="STUDENT_REGISTER">STUDENT_REGISTER</option>
              <option value="UPLOAD_RESOURCE">UPLOAD_RESOURCE</option>
              <option value="DOWNLOAD_RESOURCE">DOWNLOAD_RESOURCE</option>
              <option value="MODERATE_RESOURCE">MODERATE_RESOURCE</option>
              <option value="BACKUP_CREATE">BACKUP_CREATE</option>
              <option value="SUBMIT_REVIEW">SUBMIT_REVIEW</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500">
            Querying activity_logs table...
          </div>
        ) : logs.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No activity logs recorded matching filter.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-slate-700 text-[10px] uppercase">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">IP Address</th>
                  <th className="py-2.5 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px] text-slate-800">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-bold bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded text-[10px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {log.full_name ? (
                        <span>{log.full_name} ({log.role})</span>
                      ) : (
                        <span className="text-slate-400 italic">Guest / System</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                      {log.ip_address || '127.0.0.1'}
                    </td>
                    <td className="py-2 px-3 font-sans max-w-md truncate text-slate-700">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
