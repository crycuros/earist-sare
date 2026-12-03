import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { TableSkeleton } from '../../components/Skeleton';
import {
  FolderArchive,
  UploadCloud,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  Star,
  Download,
  AlertCircle
} from 'lucide-react';

export default function MyUploads({ setCurrentView, setSelectedResourceId }) {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUploads = async () => {
    try {
      setLoading(true);
      const res = await api.get('/resources/my-uploads');
      setUploads(res.uploads || []);
    } catch (err) {
      setError(err.message || 'Failed to load uploads.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUploads();
  }, []);

  const getStatusBadge = (status, reason) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Approved & Listed
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-100 text-rose-800" title={reason || 'Reviewer rejected'}>
            <XCircle className="w-3 h-3 mr-1" /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800">
            <Clock className="w-3 h-3 mr-1" /> Pending Moderation
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">My Academic Contributions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track the approval status and community engagement for your uploaded study materials.
          </p>
        </div>
        <button
          onClick={() => setCurrentView('upload-resource')}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-brand-800 hover:bg-brand-900 text-white rounded-md text-xs font-semibold shadow-sm transition-colors self-start sm:self-auto"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Upload Another File</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Uploads Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <TableSkeleton rows={4} cols={6} />
        ) : uploads.length === 0 ? (
          <div className="py-12 text-center p-6">
            <FolderArchive className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No uploads found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              You haven't contributed any academic notes or reviewers yet. Help your peers by uploading your study materials!
            </p>
            <button
              onClick={() => setCurrentView('upload-resource')}
              className="mt-3 inline-flex items-center space-x-1 px-3 py-1.5 bg-brand-800 text-white rounded text-xs font-semibold"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload First Resource</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Title & Description</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Metrics</th>
                  <th className="py-3 px-4">Date Uploaded</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {uploads.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-bold text-slate-900 truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {item.original_filename} ({(item.file_size_bytes / 1024).toFixed(1)} KB)
                      </div>
                      {item.rejection_reason && (
                        <div className="mt-1 text-[11px] text-rose-700 bg-rose-50 p-1.5 rounded border border-rose-200">
                          <strong>Admin Note:</strong> {item.rejection_reason}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800 font-semibold text-[11px]">
                        {item.subject_code}
                      </span>
                      <div className="text-[10px] text-brand-800 font-bold mt-0.5 font-heading">
                        {item.course || 'All Programs'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {item.category_name}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(item.status, item.rejection_reason)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3 text-[11px]">
                        <span className="flex items-center space-x-1 text-slate-600" title="Downloads">
                          <Download className="w-3 h-3 text-slate-400" />
                          <span>{item.download_count}</span>
                        </span>
                        <span className="flex items-center space-x-1 text-amber-600 font-semibold" title="Rating">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{item.avg_rating || 'N/A'}</span>
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {item.status === 'approved' ? (
                        <button
                          onClick={() => {
                            setSelectedResourceId(item.id);
                            setCurrentView('resource-details');
                          }}
                          className="inline-flex items-center space-x-1 text-brand-700 hover:text-brand-900 font-semibold text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Not public</span>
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
