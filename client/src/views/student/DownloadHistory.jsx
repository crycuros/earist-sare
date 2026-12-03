import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { TableSkeleton } from '../../components/Skeleton';
import { History, Download, FileText, ArrowRight, BookOpen } from 'lucide-react';

export default function DownloadHistory({ setCurrentView, setSelectedResourceId }) {
  const [downloads, setDownloads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    try {
      setLoading(true);
      const res = await api.get('/resources/my-downloads');
      setDownloads(res.downloads || []);
    } catch (err) {
      setError(err.message || 'Failed to load download history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Personal Download History</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Audit trail of academic documents, reviewers, and study materials you have downloaded.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <TableSkeleton rows={4} cols={7} />
        ) : downloads.length === 0 ? (
          <div className="py-12 text-center p-6">
            <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No download records found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              You haven't downloaded any academic reviewers yet. Explore our subject catalog to get started.
            </p>
            <button
              onClick={() => setCurrentView('resource-catalog')}
              className="mt-3 inline-flex items-center space-x-1 px-3 py-1.5 bg-brand-800 text-white rounded text-xs font-semibold"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Browse Catalog</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Resource Title</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Shared By</th>
                  <th className="py-3 px-4">File Specs</th>
                  <th className="py-3 px-4">Downloaded At</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {downloads.map((item) => (
                  <tr key={item.download_record_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900 max-w-xs truncate">
                      {item.title}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800 font-semibold text-[11px]">
                        {item.subject_code}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {item.category_name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {item.uploader_name}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      <span className="uppercase font-bold text-brand-800 bg-brand-50 px-1 py-0.5 rounded mr-1">
                        {item.file_type}
                      </span>
                      {(item.file_size_bytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                      {new Date(item.downloaded_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedResourceId(item.resource_id);
                          setCurrentView('resource-details');
                        }}
                        className="inline-flex items-center space-x-1 text-brand-700 hover:text-brand-900 font-semibold text-xs"
                      >
                        <span>Open Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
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
