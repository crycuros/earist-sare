import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ForumName } from '../utils/rankStyles';
import {
  MessageSquare,
  Send,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  Clock,
  Sparkles,
  HelpCircle,
  Users,
  Target
} from 'lucide-react';

function formatTimeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
}

function getCategoryIcon(cat) {
  switch (cat) {
    case 'request':
      return { icon: HelpCircle, label: 'Request', badge: 'bg-amber-100 text-amber-900 border-amber-300' };
    case 'study_group':
      return { icon: Users, label: 'Study Group', badge: 'bg-indigo-100 text-indigo-900 border-indigo-300' };
    case 'exam_prep':
      return { icon: Target, label: 'Exam Prep', badge: 'bg-rose-100 text-rose-900 border-rose-300' };
    default:
      return { icon: Sparkles, label: 'General', badge: 'bg-slate-100 text-slate-800 border-slate-300' };
  }
}

export default function DashboardShoutbox({ setCurrentView }) {
  const { user } = useAuth();
  const [shouts, setShouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickMessage, setQuickMessage] = useState('');
  const [posting, setPosting] = useState(false);

  const loadLatest = async () => {
    try {
      const res = await api.get('/shoutbox?limit=4');
      setShouts(res.shouts || []);
    } catch (e) {
      console.error('Failed to load dashboard shouts:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLatest();
    const interval = setInterval(loadLatest, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleQuickPost = async (e) => {
    e.preventDefault();
    if (!quickMessage.trim() || posting) return;

    setPosting(true);
    try {
      const res = await api.post('/shoutbox', {
        message: quickMessage.trim(),
        category: 'general'
      });
      setQuickMessage('');
      if (res.shout) {
        setShouts(prev => [res.shout, ...prev.slice(0, 3)]);
      }
    } catch (err) {
      alert(err.message || 'Failed to post shout.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 border-t-4 border-t-brand-700 rounded-xl p-5 shadow-sm space-y-4">
      
      {/* Widget Header with Lucide Icons */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <MessageSquare className="w-4 h-4 text-brand-700" />
          <h2 className="text-xs font-black uppercase tracking-wide text-brand-900 font-heading flex items-center space-x-1.5">
            <span>EARIST Student Shoutbox & Freedom Wall</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-1" />
          </h2>
        </div>
        <button
          onClick={() => setCurrentView('shoutbox')}
          className="text-xs font-bold text-brand-700 hover:text-brand-900 flex items-center space-x-1 font-heading"
        >
          <span>Open Full Wall</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Shout Input Form with Lucide Send */}
      <form onSubmit={handleQuickPost} className="relative">
        <input
          type="text"
          value={quickMessage}
          onChange={(e) => setQuickMessage(e.target.value)}
          maxLength={280}
          placeholder="Shout something to your fellow Red Foxes (study calls, questions, tips)..."
          className="w-full pl-3 pr-20 py-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-700 placeholder:text-slate-400 font-medium"
        />
        <button
          type="submit"
          disabled={posting || !quickMessage.trim()}
          className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white rounded-md text-xs font-bold transition-all flex items-center space-x-1 font-heading"
        >
          <Send className="w-3 h-3 text-gold-300" />
          <span>{posting ? '...' : 'Shout'}</span>
        </button>
      </form>

      {/* Recent Shouts Feed with Lucide Tag Badges */}
      <div className="divide-y divide-slate-100">
        {loading ? (
          <div className="py-4 space-y-2">
            <div className="h-3 w-1/3 bg-slate-100 rounded animate-pulse" />
            <div className="h-3 w-2/3 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : shouts.length === 0 ? (
          <div className="py-4 text-center text-xs text-slate-400">
            No active shouts yet. Be the first to drop a message!
          </div>
        ) : (
          shouts.map((shout) => {
            const cat = getCategoryIcon(shout.category);
            const CatIcon = cat.icon;

            return (
              <div key={shout.id} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-0.5">
                    {shout.author_avatar ? (
                      <img
                        src={shout.author_avatar}
                        alt="author"
                        className="w-4 h-4 rounded-full object-cover border border-slate-300"
                      />
                    ) : null}

                    {shout.author_role === 'admin' ? (
                      <span className="inline-flex items-center px-1.5 py-0.2 text-[8px] font-black bg-gold-400 text-brand-950 rounded uppercase shadow-sm">
                        <ShieldCheck className="w-2.5 h-2.5 mr-0.5" /> (Admin)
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

                    {shout.author_course && (
                      <span className="text-[10px] text-slate-500 font-medium truncate max-w-[140px] flex items-center">
                        <GraduationCap className="w-2.5 h-2.5 mr-0.5 text-brand-700" />
                        <span>{shout.author_course}</span>
                      </span>
                    )}

                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase font-heading ${cat.badge}`}>
                      {cat.label}
                    </span>
                  </div>

                  <span className="text-[10px] font-mono text-slate-400 flex items-center space-x-0.5 flex-shrink-0">
                    <Clock className="w-2.5 h-2.5" />
                    <span>{formatTimeAgo(shout.created_at)}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-snug line-clamp-2">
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
