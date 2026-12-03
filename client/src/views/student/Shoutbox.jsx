import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ForumName } from '../../utils/rankStyles';
import {
  MessageSquare,
  Send,
  Trash2,
  RefreshCw,
  Clock,
  ShieldCheck,
  GraduationCap,
  Sparkles,
  HelpCircle,
  Users,
  Target,
  AlertCircle,
  CheckCircle2,
  Tag
} from 'lucide-react';

const CATEGORIES = [
  { id: 'all', label: 'All Shouts' },
  { id: 'request', label: 'Reviewer Requests', badge: 'bg-amber-100 text-amber-900 border-amber-300' },
  { id: 'study_group', label: 'Study Groups', badge: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  { id: 'exam_prep', label: 'Exam Prep', badge: 'bg-rose-100 text-rose-900 border-rose-300' },
  { id: 'general', label: 'General Talk', badge: 'bg-slate-100 text-slate-800 border-slate-300' }
];

const TOPIC_OPTIONS = [
  { id: 'general', label: 'General' },
  { id: 'request', label: 'Reviewer Request' },
  { id: 'study_group', label: 'Study Group' },
  { id: 'exam_prep', label: 'Exam Prep' }
];

function formatTimeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
}

export default function Shoutbox() {
  const { user } = useAuth();
  const [shouts, setShouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('general');
  const [filterCategory, setFilterCategory] = useState('all');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchShouts = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const endpoint = filterCategory === 'all' ? '/shoutbox' : `/shoutbox?category=${filterCategory}`;
      const res = await api.get(endpoint);
      setShouts(res.shouts || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch shoutbox messages.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShouts(true);
    // Poll every 12 seconds for live freedom wall updates
    const interval = setInterval(() => {
      fetchShouts(false);
    }, 12000);
    return () => clearInterval(interval);
  }, [filterCategory]);

  const handlePostShout = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    setPosting(true);
    setError('');
    setSuccess('');

    try {
      const res = await api.post('/shoutbox', {
        message: message.trim(),
        category
      });
      setMessage('');
      setSuccess('Shout published to EARIST Freedom Wall!');
      if (res.shout) {
        setShouts(prev => [res.shout, ...prev]);
      } else {
        fetchShouts(false);
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to post shout.');
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteShout = async (shoutId) => {
    if (!window.confirm('Are you sure you want to remove this shout?')) return;
    try {
      await api.delete(`/shoutbox/${shoutId}`);
      setShouts(prev => prev.filter(s => s.id !== shoutId));
    } catch (err) {
      alert(err.message || 'Failed to delete shout.');
    }
  };

  const getCategoryMeta = (catId) => {
    const found = CATEGORIES.find(c => c.id === catId);
    if (found && found.id !== 'all') return found;
    return { label: 'General', icon: Sparkles, badge: 'bg-slate-100 text-slate-800 border-slate-300' };
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 border-t-4 border-t-brand-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono font-bold text-brand-700 uppercase tracking-wider flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>EARIST Community Live Wall</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight font-heading mt-0.5">
            Campus Shoutbox & Freedom Wall
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time peer board for study groups, reviewer inquiries, academic calls, and campus encouragement
          </p>
        </div>

        <button
          onClick={() => fetchShouts(true)}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors self-start sm:self-auto font-heading border border-slate-200"
          title="Refresh board"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-brand-700' : ''}`} />
          <span>Live Refresh</span>
        </button>
      </div>

      {/* Post Composer Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-800 font-heading flex items-center space-x-1.5">
            <MessageSquare className="w-4 h-4 text-brand-700" />
            <span>Drop a Shout / Academic Call</span>
          </div>
          <span className={`text-[11px] font-mono font-bold ${280 - message.length < 20 ? 'text-rose-600' : 'text-slate-400'}`}>
            {280 - message.length} chars left
          </span>
        </div>

        <form onSubmit={handlePostShout} className="space-y-3">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={280}
            rows={3}
            placeholder="Halimbawa: 'Sino may reviewer sa ITEC 311 midterm exam?' o 'Study group mamayang 3pm sa library!'..."
            className="w-full p-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-700 font-medium resize-none leading-relaxed placeholder:text-slate-400"
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            
            {/* Category Selector Pills (Clean Minimal Text, No Icons) */}
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1 font-heading">
                Topic:
              </span>
              {TOPIC_OPTIONS.map((c) => {
                const active = category === c.id;
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setCategory(c.id)}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-all font-heading ${
                      active
                        ? 'bg-brand-700 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={posting || !message.trim()}
              className="inline-flex items-center justify-center space-x-2 px-5 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-lg text-xs font-bold shadow-sm transition-all border-b-2 border-brand-900 uppercase tracking-wide font-heading disabled:opacity-50 disabled:cursor-not-allowed self-end sm:self-auto"
            >
              <Send className="w-3.5 h-3.5 text-gold-300" />
              <span>{posting ? 'Posting...' : 'Publish Shout'}</span>
            </button>

          </div>
        </form>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}
      </div>

      {/* Filter Category Toolbar (Minimalist Text, No Icons) */}
      <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between overflow-x-auto">
        <div className="flex items-center space-x-1.5">
          {CATEGORIES.map((cat) => {
            const active = filterCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setFilterCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap font-heading ${
                  active
                    ? 'bg-brand-700 text-white shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-mono font-bold text-slate-400 pl-4 whitespace-nowrap hidden sm:inline">
          {shouts.length} live {shouts.length === 1 ? 'shout' : 'shouts'}
        </span>
      </div>

      {/* Shouts Feed */}
      <div className="space-y-3">
        {loading && shouts.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 animate-pulse space-y-2">
                <div className="flex justify-between items-center">
                  <div className="h-4 w-32 bg-slate-200 rounded" />
                  <div className="h-3 w-16 bg-slate-100 rounded" />
                </div>
                <div className="h-3.5 w-full bg-slate-100 rounded" />
                <div className="h-3.5 w-3/4 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : shouts.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
            <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800 font-heading uppercase">No shouts found in this topic</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Walang active shouts sa topic na ito. Maging unang mag-post!
            </p>
          </div>
        ) : (
          shouts.map((shout) => {
            const isOwner = user?.id === shout.user_id;
            const isAdmin = user?.role === 'admin';
            const catMeta = getCategoryMeta(shout.category);
            const CatIcon = catMeta.icon || Sparkles;

            return (
              <div
                key={shout.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-slate-300 transition-all space-y-2 group"
              >
                {/* Shout Author Bar */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    {shout.author_avatar && (
                      <img
                        src={shout.author_avatar}
                        alt="author"
                        className="w-5 h-5 rounded-full object-cover border border-slate-300 shadow-xs"
                      />
                    )}
                    
                    {/* Author Name */}
                    {shout.author_role === 'admin' ? (
                      <span className="inline-flex items-center px-1.5 py-0.2 text-[9px] font-black bg-gold-400 text-brand-950 rounded tracking-wider uppercase shadow-sm mr-1 font-heading">
                        <ShieldCheck className="w-3 h-3 mr-0.5" /> (Admin)
                      </span>
                    ) : (
                      <ForumName
                        name={
                          shout.author_first_name && shout.author_last_name
                            ? `${shout.author_first_name} ${shout.author_last_name}`
                            : shout.author_name
                        }
                        rankTitle={shout.author_rank_title}
                        className="text-xs font-black"
                      />
                    )}

                    {/* Course Department Tag */}
                    {shout.author_course && (
                      <span className="inline-flex items-center text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-medium">
                        <GraduationCap className="w-3 h-3 mr-0.5 text-brand-700" />
                        <span className="truncate max-w-[180px]">{shout.author_course}</span>
                      </span>
                    )}

                    {/* Topic Badge (Minimal, No Icon) */}
                    <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded border uppercase font-heading ${catMeta.badge}`}>
                      {catMeta.label}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <span className="text-[10px] font-mono text-slate-400 flex items-center space-x-1" title={shout.created_at}>
                      <Clock className="w-3 h-3" />
                      <span>{formatTimeAgo(shout.created_at)}</span>
                    </span>

                    {/* Delete button with Lucide Trash2 (Owner or Admin) */}
                    {(isOwner || isAdmin) && (
                      <button
                        onClick={() => handleDeleteShout(shout.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 rounded transition-all"
                        title={isAdmin && !isOwner ? 'Admin Moderation: Delete shout' : 'Delete my shout'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Shout Message Body */}
                <p className="text-xs text-slate-800 leading-relaxed font-normal whitespace-pre-wrap pl-0.5">
                  {shout.message}
                </p>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
