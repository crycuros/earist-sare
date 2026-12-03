import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { DashboardSkeleton } from '../../components/Skeleton';
import DashboardShoutbox from '../../components/DashboardShoutbox';
import { ForumName } from '../../utils/rankStyles';
import {
  BookOpen,
  UploadCloud,
  Download,
  Star,
  Clock,
  ArrowRight,
  TrendingUp,
  Megaphone,
  GraduationCap,
  Trophy,
  Medal,
  Award,
  Crown,
  Sparkles,
  FileCheck
} from 'lucide-react';

export function getForumNameClass(rankTitle) {
  switch (rankTitle) {
    case 'Red Fox Master Scholar':
      return 'forum-name-master';
    case 'Campus Academic Leader':
      return 'forum-name-leader';
    case "Dean's Lister Contributor":
      return 'forum-name-deans';
    case 'Active Scholar':
      return 'forum-name-active';
    default:
      return 'forum-name-freshman';
  }
}

function getRankBadge(rankTitle) {
  switch (rankTitle) {
    case 'Red Fox Master Scholar':
      return {
        badgeStyle: 'text-amber-800 bg-amber-50 border-amber-300',
        icon: Crown,
        iconColor: 'text-amber-600'
      };
    case 'Campus Academic Leader':
      return {
        badgeStyle: 'text-indigo-800 bg-indigo-50 border-indigo-200',
        icon: Award,
        iconColor: 'text-indigo-600'
      };
    case "Dean's Lister Contributor":
      return {
        badgeStyle: 'text-blue-800 bg-blue-50 border-blue-200',
        icon: Medal,
        iconColor: 'text-blue-600'
      };
    case 'Active Scholar':
      return {
        badgeStyle: 'text-emerald-800 bg-emerald-50 border-emerald-200',
        icon: Sparkles,
        iconColor: 'text-emerald-600'
      };
    default:
      return {
        badgeStyle: 'text-slate-600 bg-slate-100 border-slate-200',
        icon: GraduationCap,
        iconColor: 'text-slate-500'
      };
  }
}

export default function StudentDashboard({ setCurrentView, setSelectedResourceId }) {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [enrollment, setEnrollment] = useState({ activeSubjects: [], currentTerm: '' });
  const [leaderboard, setLeaderboard] = useState(null);
  const [leaderboardTab, setLeaderboardTab] = useState('rated'); // 'rated' | 'posts' | 'impact'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Strictly compute First Name and Surname ONLY
  const firstName = user?.first_name || (user?.full_name ? user.full_name.split(' ')[0] : 'Student');
  const lastName = user?.last_name || (user?.full_name ? user.full_name.split(' ').slice(-1)[0] : '');
  const displayName = `${firstName} ${lastName}`.trim();

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [statsData, annData, corData, lbData] = await Promise.all([
          api.get('/resources/metrics/stats'),
          api.get('/meta/announcements'),
          api.get('/cor/my-enrollment').catch(() => ({ activeSubjects: [] })),
          api.get('/resources/leaderboard').catch(() => null)
        ]);
        setStats(statsData);
        setAnnouncements(annData.announcements || []);
        setEnrollment(corData);
        setLeaderboard(lbData);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  // Get active leaderboard list based on selected tab
  const getActiveLeaderboardList = () => {
    if (!leaderboard) return [];
    if (leaderboardTab === 'rated') return leaderboard.topRated || [];
    if (leaderboardTab === 'posts') return leaderboard.mostPosts || [];
    if (leaderboardTab === 'impact') return leaderboard.mostImpact || [];
    return [];
  };

  const activeList = getActiveLeaderboardList();

  return (
    <div className="space-y-6">
      
      {/* 2-Column Responsive Layout: Main Content (Left) + Campus Leaderboard (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Column (2 Cols): Student Hub Content */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* EARIST Student Banner */}
          <div className="bg-white border border-slate-200 border-t-4 border-t-brand-700 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold text-brand-700 uppercase tracking-wider font-mono flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-gold-500"></span>
                  <span>EARIST Student Academic Resource Portal</span>
                </div>
                <h1 className="text-xl font-black text-slate-900 mt-1 uppercase tracking-tight font-heading">
                  Welcome, {displayName}!
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  <span className="font-bold text-brand-800">{user?.course_department}</span> • Year {user?.year_level} • Student ID: <span className="font-mono font-bold text-slate-800">{user?.student_id || 'N/A'}</span>
                </p>
              </div>
              <div className="flex items-center space-x-2.5">
                <button
                  onClick={() => setCurrentView('upload-resource')}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-sm transition-all border-b-2 border-brand-900 uppercase tracking-wide font-heading"
                >
                  <UploadCloud className="w-4 h-4 text-gold-300" />
                  <span>Contribute Reviewer</span>
                </button>
                <button
                  onClick={() => setCurrentView('resource-catalog')}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 transition-all uppercase tracking-wide font-heading"
                >
                  <BookOpen className="w-4 h-4 text-brand-700" />
                  <span>Explore Catalog</span>
                </button>
              </div>
            </div>
          </div>

          {/* Broadcast Announcements */}
          {announcements.length > 0 && (
            <div className="space-y-2">
              {announcements.slice(0, 2).map((ann) => (
                <div
                  key={ann.id}
                  className={`p-3.5 rounded-xl border flex items-start space-x-3 ${
                    ann.priority === 'urgent'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : ann.priority === 'high'
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-red-50/60 border-red-200 text-brand-950'
                  }`}
                >
                  <div className="w-7 h-7 rounded-lg bg-brand-700 text-gold-300 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Megaphone className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-black uppercase tracking-wide text-brand-900 font-heading">{ann.title}</div>
                    <div className="text-xs mt-0.5 text-slate-700 leading-relaxed">{ann.content}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* COR Synchronized Enrolled Subjects */}
          <div className="bg-white border border-slate-200 border-l-4 border-l-brand-700 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <div className="flex items-center space-x-1.5 text-[10px] font-bold text-brand-700 uppercase tracking-wider font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Official EARIST COR Telemetry</span>
                </div>
                <h2 className="text-xs font-black uppercase tracking-wide text-brand-900 font-heading mt-0.5">
                  My Active Enrolled Subjects ({enrollment.activeSubjects?.length || 0})
                </h2>
                <div className="text-[11px] text-slate-500">
                  {enrollment.currentTerm || 'First Semester AY 2026-2027'} • Year {user?.year_level}
                </div>
              </div>

              <button
                onClick={() => setCurrentView('cor-management')}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-800 rounded-lg text-xs font-bold transition-all border border-brand-200 uppercase tracking-wide font-heading self-start sm:self-auto"
              >
                <FileCheck className="w-3.5 h-3.5 text-brand-700" />
                <span>Upload / Update COR</span>
              </button>
            </div>

            {enrollment.activeSubjects && enrollment.activeSubjects.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-1">
                {enrollment.activeSubjects.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => setCurrentView('resource-catalog')}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-brand-700 transition-all cursor-pointer group"
                    title={`${s.subject_code} - ${s.subject_title}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-brand-800 group-hover:text-brand-900 truncate">
                        {s.subject_code}
                      </span>
                      <span className="text-[9px] font-mono font-bold text-slate-500 bg-white px-1 rounded border border-slate-200">
                        {s.section || '4A'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-600 truncate mt-1" title={s.subject_title}>
                      {s.subject_title}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-3 text-center text-xs text-slate-400">
                No COR uploaded yet. Click "Upload / Update COR" above to automatically recognize your enrolled subjects!
              </div>
            )}
          </div>

          {/* Community Shoutbox & Freedom Wall Widget */}
          <DashboardShoutbox setCurrentView={setCurrentView} />

          {/* Featured: Reviewers Curated for Student's Specific Course */}
          <div className="bg-white border border-slate-200 border-t-4 border-t-gold-500 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <GraduationCap className="w-4 h-4 text-brand-700" />
                <h2 className="text-xs font-black uppercase tracking-wide text-brand-900 font-heading">
                  Curated for your Program: <span className="text-brand-700 underline">{stats?.studentCourse || user?.course_department}</span>
                </h2>
              </div>
              <button
                onClick={() => setCurrentView('resource-catalog')}
                className="text-xs font-bold text-brand-700 hover:text-brand-900 flex items-center space-x-1 font-heading"
              >
                <span>Browse All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {stats?.courseRecommended && stats.courseRecommended.length > 0 ? (
                stats.courseRecommended.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedResourceId(item.id);
                      setCurrentView('resource-details');
                    }}
                    className="p-3 rounded-lg border border-slate-200 hover:border-brand-700 bg-slate-50/50 hover:bg-white transition-all cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] mb-1">
                        <span className="font-mono font-bold text-brand-800 bg-brand-50 px-1.5 py-0.2 rounded border border-brand-200">
                          {item.subject_code}
                        </span>
                        <span className="text-slate-500 font-medium">{item.category_name}</span>
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 group-hover:text-brand-700 transition-colors font-heading line-clamp-1">
                        {item.title}
                      </h3>
                    </div>
                    <div className="pt-2 mt-2 border-t border-slate-200 flex items-center justify-between text-[10px]">
                      <span className="font-mono uppercase font-black text-brand-800 bg-red-100 px-1 rounded">
                        {item.file_type}
                      </span>
                      <div className="flex items-center space-x-1 text-gold-600 font-bold">
                        <Star className="w-3 h-3 fill-gold-400 text-gold-500" />
                        <span>{item.avg_rating || '5.0'}</span>
                        <span className="text-slate-400 font-normal">({item.download_count} dls)</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-4 text-center text-xs text-slate-400 col-span-3">
                  No course-specific materials uploaded yet. Be the first to contribute for your degree program!
                </div>
              )}
            </div>
          </div>

          {/* Popular & Recent Uploads Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Popular Resources */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center space-x-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-gold-600" />
                  <h3 className="text-xs font-black uppercase tracking-wide text-brand-900 font-heading">Popular Reviewers</h3>
                </div>
                <button
                  onClick={() => setCurrentView('resource-catalog')}
                  className="text-[11px] font-bold text-brand-700 hover:text-brand-900 font-heading"
                >
                  View all
                </button>
              </div>

              <div className="divide-y divide-slate-100 mt-1">
                {stats?.popular && stats.popular.length > 0 ? (
                  stats.popular.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedResourceId(item.id);
                        setCurrentView('resource-details');
                      }}
                      className="py-2.5 flex items-center justify-between hover:bg-slate-50 px-1.5 rounded cursor-pointer transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-900 truncate hover:text-brand-700 font-heading">{item.title}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">{item.subject_code} • {item.download_count} dls</div>
                      </div>
                      <div className="flex items-center space-x-1 text-xs text-gold-600 font-bold flex-shrink-0">
                        <Star className="w-3 h-3 fill-gold-400 text-gold-500" />
                        <span>{item.avg_rating || '5.0'}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-4 text-center text-xs text-slate-400">No popular resources yet.</div>
                )}
              </div>
            </div>

            {/* Recently Uploaded */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-brand-700" />
                  <h3 className="text-xs font-black uppercase tracking-wide text-brand-900 font-heading">Recent Uploads</h3>
                </div>
                <button
                  onClick={() => setCurrentView('resource-catalog')}
                  className="text-[11px] font-bold text-brand-700 hover:text-brand-900 font-heading"
                >
                  Catalog
                </button>
              </div>

              <div className="divide-y divide-slate-100 mt-1">
                {stats?.recent && stats.recent.length > 0 ? (
                  stats.recent.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedResourceId(item.id);
                        setCurrentView('resource-details');
                      }}
                      className="py-2.5 flex items-center justify-between hover:bg-slate-50 px-1.5 rounded cursor-pointer transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-900 truncate hover:text-brand-700 font-heading">{item.title}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">{item.subject_code}</div>
                      </div>
                      <span className="text-[9px] font-mono uppercase bg-red-100 text-brand-800 border border-brand-200 px-1.5 py-0.5 rounded font-black flex-shrink-0">
                        {item.file_type}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="py-4 text-center text-xs text-slate-400">No recent resources.</div>
                )}
              </div>
            </div>
          </div>

        </div>

        {/* Right Column (1 Col): Campus Leaderboard & Contributor Rankings */}
        <div className="lg:col-span-1 space-y-5 sticky top-[120px]">
          
          {/* Main Leaderboard Widget (Minimalist, Real Database Metrics) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            
            {/* Leaderboard Header (Minimal, No Icon) */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 font-heading">
                Campus Leaderboard
              </h2>
              <span className="text-[10px] font-mono font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Live Data
              </span>
            </div>

            {/* Filter Tabs: Top Rated | Most Posts | Top Impact */}
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setLeaderboardTab('rated')}
                className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all font-heading ${
                  leaderboardTab === 'rated'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Top Rated
              </button>

              <button
                type="button"
                onClick={() => setLeaderboardTab('posts')}
                className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all font-heading ${
                  leaderboardTab === 'posts'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Most Posts
              </button>

              <button
                type="button"
                onClick={() => setLeaderboardTab('impact')}
                className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all font-heading ${
                  leaderboardTab === 'impact'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Top Impact
              </button>
            </div>

            {/* Leaderboard Top List */}
            <div className="space-y-2">
              {activeList.length > 0 ? (
                activeList.map((item, idx) => {
                  const rank = idx + 1;
                  const itemFirst = item.first_name || item.full_name?.split(' ')[0] || '';
                  const itemLast = item.last_name || item.full_name?.split(' ').slice(-1)[0] || '';
                  const nameStr = `${itemFirst} ${itemLast}`.trim();
                  const itemInitials = `${itemFirst[0] || 'E'}${itemLast[0] || 'S'}`.toUpperCase();
                  const rankInfo = getRankBadge(item.rank_title);
                  const RankIcon = rankInfo.icon;

                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-lg border transition-all flex items-center space-x-3 ${
                        item.id === user?.id
                          ? 'bg-amber-50/70 border-gold-300 ring-1 ring-gold-400'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {/* Clean Rank Number (No Medals/Clutter) */}
                      <div className="flex-shrink-0 w-6 text-center font-mono font-bold text-xs text-slate-400">
                        #{rank}
                      </div>

                      {/* Solid Flat Avatar (NO GRADIENT) */}
                      <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 flex-shrink-0 bg-[#7a0c0c] text-white flex items-center justify-center text-[10px] font-black font-heading shadow-xs">
                        {item.avatar_url ? (
                          <img src={item.avatar_url} alt={nameStr} className="w-full h-full object-cover" />
                        ) : (
                          <span>{itemInitials}</span>
                        )}
                      </div>

                      {/* Student Details & Forum-Style Shimmering Name */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-1.5 truncate">
                          <ForumName name={nameStr} rankTitle={item.rank_title} className="text-xs" />
                          {item.id === user?.id && (
                            <span className="text-[10px] text-brand-700 font-bold font-mono flex-shrink-0">(You)</span>
                          )}
                        </div>

                        {/* Clean unboxed rank title & department */}
                        <div className="text-[10px] text-slate-500 font-medium truncate mt-0.5 flex items-center space-x-1">
                          <span className="font-semibold text-slate-600">{item.rank_title}</span>
                          <span className="text-slate-300">•</span>
                          <span>{item.course_department || 'EARIST Student'}</span>
                        </div>
                      </div>

                      {/* Real Data Metric Display */}
                      <div className="text-right flex-shrink-0">
                        {leaderboardTab === 'rated' ? (
                          <div className="text-right">
                            <div className="flex items-center justify-end space-x-1 text-gold-600 font-bold text-xs font-mono">
                              <Star className="w-3 h-3 fill-gold-400 text-gold-500" />
                              <span>{item.avg_rating}</span>
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono">
                              {item.total_ratings_count} {item.total_ratings_count === 1 ? 'rating' : 'ratings'}
                            </div>
                          </div>
                        ) : leaderboardTab === 'posts' ? (
                          <div className="text-right">
                            <div className="text-xs font-black text-brand-800 font-mono">
                              {item.total_posts}
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono">
                              {item.total_posts === 1 ? 'upload' : 'uploads'}
                            </div>
                          </div>
                        ) : (
                          <div className="text-right">
                            <div className="text-xs font-black text-emerald-700 font-mono">
                              {item.total_downloads}
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono">
                              downloads
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-6 text-center text-xs text-slate-400">
                  No rankings registered yet.
                </div>
              )}
            </div>

            {/* User's Personal Standing Summary */}
            {leaderboard?.myStanding && (
              <div className="pt-3 border-t border-slate-100">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 font-heading">Your Campus Standing</span>
                    <span className="font-mono font-black text-brand-800">
                      Rank #{leaderboard.myStanding.rankNumber} of {leaderboard.myStanding.totalStudents}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 flex items-center justify-between">
                    <span>Rank Tier:</span>
                    <span className={`text-xs font-heading ${getForumNameClass(leaderboard.myStanding.data?.rank_title || 'Freshman Contributor')}`}>
                      {leaderboard.myStanding.data?.rank_title || 'Freshman Contributor'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 flex items-center justify-between">
                    <span>Reputation Points:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {leaderboard.myStanding.data?.points || 0} pts
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Action Call to Contribute */}
            <button
              onClick={() => setCurrentView('upload-resource')}
              className="w-full py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center justify-center space-x-1.5 uppercase tracking-wide font-heading"
            >
              <UploadCloud className="w-3.5 h-3.5 text-gold-300" />
              <span>Share Notes & Climb Rank</span>
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}
