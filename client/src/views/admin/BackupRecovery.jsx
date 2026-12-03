import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  Archive,
  Download,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  FileArchive,
  Database,
  HardDrive
} from 'lucide-react';

export default function BackupRecovery() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoringId, setRestoringId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const loadBackups = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/backups');
      setBackups(res.backups || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch backups.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBackups();
  }, []);

  const handleCreateBackup = async (type) => {
    setCreating(true);
    setSuccessMsg('');
    setError('');
    try {
      const res = await api.post('/admin/backups/create', { type });
      setSuccessMsg(res.message);
      loadBackups();
    } catch (err) {
      setError(err.message || 'Backup creation failed.');
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadBackup = (id, filename) => {
    const token = localStorage.getItem('token');
    const link = document.createElement('a');
    link.href = `/api/admin/backups/${id}/download`;
    // Set token via fetch or direct navigation
    window.open(`/api/admin/backups/${id}/download?token=${token}`, '_blank');
  };

  const handleRestore = async (id, filename) => {
    if (!confirm(`CAUTION: Restoring from snapshot "${filename}" will replace the active database. Proceed?`)) return;

    setRestoringId(id);
    setSuccessMsg('');
    setError('');
    try {
      const res = await api.post(`/admin/backups/${id}/restore`, {});
      setSuccessMsg(res.message);
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err) {
      setError(err.message || 'Database restore failed.');
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-brand-800 uppercase tracking-wider font-bold">
            Module 06 • Administration Suite
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">System Backup & Disaster Recovery</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create atomic SQLite database snapshots, package uploaded documents into ZIP archives, and restore data points.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => handleCreateBackup('database')}
            disabled={creating}
            className="inline-flex items-center space-x-1.5 px-3 py-2 bg-brand-800 hover:bg-brand-900 text-white rounded-md text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Create DB Snapshot</span>
          </button>

          <button
            onClick={() => handleCreateBackup('full_archive')}
            disabled={creating}
            className="inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Create Full ZIP Archive</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-2 font-medium">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Backup History Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
            <Archive className="w-4 h-4 text-brand-700" />
            <span>Available Backup Archives ({backups.length})</span>
          </h2>
          <span className="text-[11px] text-slate-400 font-mono">Stored in /backups directory</span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500">
            Querying backup catalog...
          </div>
        ) : backups.length === 0 ? (
          <div className="py-10 text-center p-6">
            <FileArchive className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No backups created yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Click the button above to generate your first instantaneous SQLite snapshot.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Backup Filename</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">File Size</th>
                  <th className="py-3 px-4">Created By</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-mono text-[11px]">
                {backups.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {b.filename}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        b.backup_type === 'database'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {b.backup_type}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {(b.file_size_bytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-3 px-4 font-sans text-slate-800">
                      {b.creator_name}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(b.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 font-sans">
                      {b.backup_type === 'database' && (
                        <button
                          onClick={() => handleRestore(b.id, b.filename)}
                          disabled={restoringId === b.id}
                          className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                          <span className="flex items-center space-x-1">
                            <RotateCcw className="w-3 h-3" />
                            <span>{restoringId === b.id ? 'Restoring...' : 'Restore DB'}</span>
                          </span>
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

    </div>
  );
}
