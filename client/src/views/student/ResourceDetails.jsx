import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowLeft,
  Download,
  Star,
  User,
  Calendar,
  FileText,
  Tag,
  AlertTriangle,
  Trash2,
  Send,
  CheckCircle,
  ShieldAlert
} from 'lucide-react';

export default function ResourceDetails({ resourceId, setCurrentView }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [error, setError] = useState('');

  // Rating & Review Form
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');

  // Report Modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState('');

  const loadDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/resources/${resourceId}`);
      setData(res);

      // Pre-fill user review if already submitted
      if (user && res.reviews) {
        const myRev = res.reviews.find(r => r.user_id === user.id);
        if (myRev) {
          setRating(myRev.rating);
          setReviewText(myRev.review_text || '');
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load resource details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (resourceId) loadDetails();
  }, [resourceId]);

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadSuccess(false);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/resources/${resourceId}/download`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.message || 'Download failed.');
      }

      // Extract filename from Content-Disposition header if available
      const disposition = response.headers.get('content-disposition');
      let filename = data?.resource?.original_filename || 'academic_document';
      if (disposition && disposition.indexOf('filename=') !== -1) {
        const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, '');
        }
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      setDownloadSuccess(true);
      // Reload details to reflect new download_count
      loadDetails();
    } catch (err) {
      setError(err.message || 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      setError('Please log in to submit a rating or review.');
      return;
    }

    setSubmittingReview(true);
    setReviewSuccess('');
    setError('');

    try {
      const res = await api.post('/reviews', {
        resource_id: resourceId,
        rating,
        review_text: reviewText
      });
      setReviewSuccess(res.message);
      loadDetails();
    } catch (err) {
      setError(err.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (revId) => {
    if (!confirm('Are you sure you want to delete your review?')) return;
    try {
      await api.delete(`/reviews/${revId}`);
      setReviewText('');
      setRating(5);
      loadDetails();
    } catch (err) {
      setError(err.message || 'Failed to delete review.');
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    setReporting(true);
    try {
      const res = await api.post(`/resources/${resourceId}/report`, { reason: reportReason });
      setReportSuccess(res.message);
      setTimeout(() => {
        setShowReportModal(false);
        setReportReason('');
        setReportSuccess('');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to submit report.');
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
        Loading resource specifications...
      </div>
    );
  }

  if (!data?.resource) {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 text-center">
        <p className="text-xs text-rose-600 font-semibold">{error || 'Resource not found.'}</p>
        <button
          onClick={() => setCurrentView('resource-catalog')}
          className="mt-3 text-xs font-semibold text-brand-700 hover:underline"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const res = data.resource;
  const reviews = data.reviews || [];
  const myReview = user ? reviews.find(r => r.user_id === user.id) : null;

  return (
    <div className="space-y-6">
      
      {/* Back button */}
      <div>
        <button
          onClick={() => setCurrentView('resource-catalog')}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Resource Catalog</span>
        </button>
      </div>

      {/* Main Details Card */}
      <div className="bg-white rounded-xl border border-slate-200 border-t-4 border-t-brand-700 p-6 shadow-sm space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-brand-50 text-brand-800 border border-brand-200">
                {res.subject_code}
              </span>
              <span className="font-heading text-xs font-bold px-2.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200">
                {res.course || 'All Programs'}
              </span>
              <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                {res.category_name}
              </span>
              <span className="font-mono text-xs font-bold text-brand-800 uppercase px-2 py-0.5 rounded bg-brand-50 border border-brand-200">
                {res.file_type}
              </span>
            </div>

            <h1 className="text-xl font-black text-slate-900 tracking-tight leading-snug uppercase">
              {res.title}
            </h1>

            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
              {res.description}
            </p>
          </div>

          {/* Action Box: Download & Report */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2 flex-shrink-0">
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 bg-brand-700 hover:bg-brand-800 text-white rounded-lg text-xs font-bold shadow-sm transition-all border-b-2 border-brand-900 uppercase tracking-wide disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-gold-300" />
              <span>{downloading ? 'Preparing File...' : 'Download Resource'}</span>
            </button>

            {downloadSuccess && (
              <div className="text-[11px] text-emerald-600 font-semibold flex items-center space-x-1 justify-center">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Downloaded & logged!</span>
              </div>
            )}

            <button
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 text-xs text-slate-500 hover:text-rose-600 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Report Resource</span>
            </button>
          </div>
        </div>

        {/* Metadata Grid */}
        <div>
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3 font-mono">
            Resource Specifications & Academic Metadata
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Subject Title</div>
              <div className="text-xs font-bold text-slate-800 mt-0.5 truncate">{res.subject_title}</div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Uploader</div>
              <div className="text-xs font-bold text-slate-800 mt-0.5 truncate">{res.uploader_name}</div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Academic Term</div>
              <div className="text-xs font-bold text-slate-800 mt-0.5">{res.academic_year || '2025-2026'}</div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">File Size</div>
              <div className="text-xs font-bold text-slate-800 mt-0.5 font-mono">
                {(res.file_size_bytes / 1024).toFixed(1)} KB
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Downloads</div>
              <div className="text-xs font-bold text-slate-800 mt-0.5 font-mono">{res.download_count}</div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Community Rating</div>
              <div className="text-xs font-bold text-amber-600 mt-0.5 flex items-center space-x-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{res.avg_rating || '5.0'}</span>
                <span className="text-slate-400 text-[10px]">({res.review_count})</span>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Ratings & Reviews Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Submit / Update Rating */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {myReview ? 'Update Your Rating & Review' : 'Rate this Academic Resource'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Help your fellow EARIST peers identify the most accurate and helpful reviewers.
            </p>
          </div>

          {reviewSuccess && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-1.5 font-medium">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{reviewSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSubmitReview} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Star Rating (1 - 5)</label>
              <div className="flex items-center space-x-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className="p-1 hover:scale-110 transition-transform focus:outline-none"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-slate-700 ml-2">{rating} / 5</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Review / Comments</label>
              <textarea
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your thoughts: accuracy of notes, clarity of solutions, subject relevance..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
              />
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="submit"
                disabled={submittingReview}
                className="flex-1 inline-flex items-center justify-center space-x-1.5 py-2 px-3 bg-brand-800 hover:bg-brand-900 text-white rounded-md text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submittingReview ? 'Submitting...' : myReview ? 'Update Review' : 'Submit Review'}</span>
              </button>

              {myReview && (
                <button
                  type="button"
                  onClick={() => handleDeleteReview(myReview.id)}
                  className="p-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                  title="Delete your review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Reviews List */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Student Reviews ({reviews.length})
            </h3>
            <div className="text-xs font-semibold text-amber-600 flex items-center space-x-1">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>Average: {res.avg_rating || '5.0'} / 5.0</span>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {reviews.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No reviews yet. Be the first student to review this material!
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-800">{rev.reviewer_name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({rev.course_department || 'Student'})</span>
                    </div>
                    <div className="flex items-center text-amber-500">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>
                  {rev.review_text && (
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.review_text}</p>
                  )}
                  <div className="text-[10px] text-slate-400 font-mono">
                    {new Date(rev.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 text-rose-700">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-bold">Report Academic Resource</h3>
            </div>
            <p className="text-xs text-slate-600">
              Please specify why this resource violates academic guidelines (e.g. copyright infringement, irrelevant content, malicious file, or incorrect exam keys).
            </p>

            {reportSuccess && (
              <div className="p-2.5 rounded bg-emerald-50 text-emerald-800 text-xs font-semibold">
                {reportSuccess}
              </div>
            )}

            <form onSubmit={handleReport} className="space-y-3">
              <textarea
                required
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Explain the issue..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-brand-700 focus:outline-none"
              />
              <div className="flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="px-4 py-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-md font-semibold transition-colors disabled:opacity-50"
                >
                  {reporting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
