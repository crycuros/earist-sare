import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  HardDrive,
  FileText,
  PieChart,
  Folder,
  RefreshCw,
  FileCheck,
  AlertCircle
} from 'lucide-react';

export default function StorageManagement() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStorageStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/storage/stats');
      setStats(res);
    } catch (err) {
      setError(err.message || 'Failed to fetch storage stats.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStorageStats();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-brand-800 uppercase tracking-wider font-bold">
            Module 07 • Administration Suite
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Server File Storage Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor physical file directory storage usage, file types breakdown, and document distribution.
          </p>
        </div>
        <button
          onClick={loadStorageStats}
          className="inline-flex items-center space-x-1 px-3 py-1.5 border border-slate-300 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Storage</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Storage Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Used Server Storage</div>
          <div className="text-2xl font-bold text-brand-900 mt-1 font-mono">
            {stats?.totalSizeFormatted || '0.00 MB'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Physical files on disk (/uploads)</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Uploaded Files</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {stats?.totalFiles || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Reviewers, notes, and study guides</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Server Storage Path</div>
          <div className="text-xs font-bold text-slate-800 mt-2 font-mono truncate bg-slate-50 p-2 rounded border border-slate-200">
            c:\Users\cyber\Desktop\SYSAD\uploads
          </div>
        </div>
      </div>

      {/* File Formats Breakdown & Largest Files */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Type Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <PieChart className="w-4 h-4 text-brand-700" />
            <h2 className="text-sm font-bold text-slate-900">File Format Distribution</h2>
          </div>

          <div className="space-y-3">
            {stats?.typeDistribution && Object.keys(stats.typeDistribution).length > 0 ? (
              Object.entries(stats.typeDistribution).map(([ext, count]) => (
                <div key={ext} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="font-mono text-xs uppercase font-bold text-brand-900">
                    .{ext} Document
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-800 font-mono">{count} file(s)</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">No storage files detected.</div>
            )}
          </div>
        </div>

        {/* Largest Uploaded Files */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <FileText className="w-4 h-4 text-brand-700" />
            <h2 className="text-sm font-bold text-slate-900">Largest Stored Academic Documents</h2>
          </div>

          <div className="divide-y divide-slate-100">
            {stats?.largestFiles && stats.largestFiles.length > 0 ? (
              stats.largestFiles.map((file, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-3 truncate">
                    <div className="font-mono font-bold text-slate-800 truncate">{file.filename}</div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {new Date(file.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-bold text-brand-800 flex-shrink-0">
                    {(file.sizeBytes / 1024).toFixed(1)} KB
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">No files found.</div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
