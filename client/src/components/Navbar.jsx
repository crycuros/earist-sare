import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { ForumName } from '../utils/rankStyles';
import {
  LogOut,
  User,
  ShieldCheck,
  GraduationCap,
  Trophy,
  Star,
  UploadCloud,
  FileCheck,
  FolderArchive,
  ChevronDown
} from 'lucide-react';

export default function Navbar({ currentView, setCurrentView }) {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userStats, setUserStats] = useState(null);
  const dropdownRef = useRef(null);

  // Strictly First Name and Surname ONLY
  const firstName = user?.first_name || (user?.full_name ? user.full_name.split(' ')[0] : 'Student');
  const lastName = user?.last_name || (user?.full_name ? user.full_name.split(' ').slice(-1)[0] : '');
  const displayName = `${firstName} ${lastName}`.trim();
  const initials = `${firstName[0] || 'E'}${lastName[0] || 'S'}`.toUpperCase();

  function getForumNameClass(rankTitle) {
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

  // Load user stats for profile popup
  useEffect(() => {
    if (!user) return;
    async function loadStats() {
      try {
        const data = await api.get('/resources/metrics/stats');
        setUserStats(data);
      } catch (e) {
        // Fallback silently if not yet loaded
      }
    }
    loadStats();
  }, [user]);

  // Click outside listener for dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 shadow-md">
      
      {/* Top Institutional Header (White Background matching EARIST official website) */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* EARIST Official Name & Official Seal */}
          <div
            className="flex items-center space-x-3 cursor-pointer group"
            onClick={() => setCurrentView(user?.role === 'admin' ? 'admin-dashboard' : 'student-dashboard')}
          >
            <img
              src="/earist-logo.png"
              alt="EARIST Official Seal"
              className="w-12 h-12 sm:w-13 sm:h-13 object-contain flex-shrink-0 group-hover:scale-105 transition-transform drop-shadow"
            />
            <div>
              <div className="text-[13px] sm:text-[15px] font-black tracking-tight text-brand-700 uppercase leading-none font-heading">
                Eulogio "Amang" Rodriguez
              </div>
              <div className="text-[11px] sm:text-[13px] font-extrabold tracking-tight text-slate-800 uppercase leading-snug font-heading">
                Institute of Science and Technology
              </div>
              <div className="text-[9px] sm:text-[10px] font-mono font-semibold text-slate-500 uppercase tracking-wider">
                Nagtahan, Sampaloc, Manila • College of Computer Studies
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Main Bar (Iconic EARIST Vibrant Red #C62828 with Gold Accent Stripe #F59E0B) */}
      <div className="bg-brand-700 text-white border-b-4 border-gold-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-12">
            
            {/* System Title in Red Bar */}
            <div
              className="flex items-center space-x-2 cursor-pointer"
              onClick={() => setCurrentView(user?.role === 'admin' ? 'admin-dashboard' : 'student-dashboard')}
            >
              <div className="font-heading font-black text-sm sm:text-base tracking-wide text-white uppercase flex items-center space-x-2">
                <span>Student Academic Resource Exchange</span>
                <span className="bg-gold-400 text-brand-950 text-[10px] font-black px-2 py-0.5 rounded shadow-sm">
                  SARE
                </span>
              </div>
            </div>

            {/* User Profile / Status */}
            <div className="flex items-center space-x-3">
              {user ? (
                <div className="relative" ref={dropdownRef}>
                  
                  {/* Trigger Pill Button (Matches Image 2 Navbar Header) */}
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center space-x-2.5 py-1 px-2 rounded-lg hover:bg-brand-800 transition-colors border border-transparent hover:border-brand-600 focus:outline-none"
                    title="Open Account Profile & Stats"
                  >
                    {/* User Avatar */}
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt="Avatar"
                        className="w-8 h-8 rounded-full object-cover border-2 border-gold-400 shadow-sm"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#7a0c0c] text-gold-300 border border-gold-400/80 flex items-center justify-center text-xs font-black font-heading shadow-sm">
                        {initials}
                      </div>
                    )}

                    {/* First Name & Surname */}
                    <div className="hidden sm:block text-left">
                      <div className="text-xs font-bold leading-tight font-heading flex items-center space-x-1">
                        {user.role === 'admin' ? (
                          <span className="text-white">{displayName}</span>
                        ) : (
                          <ForumName name={displayName} rankTitle={userStats?.myRankTitle} className="text-xs" />
                        )}
                        <ChevronDown className="w-3 h-3 text-gold-300" />
                      </div>
                      <div className="text-[10px] text-amber-200/90 font-mono">
                        {user.role === 'admin' ? '(Admin)' : userStats?.myRankTitle || 'Student Contributor'}
                      </div>
                    </div>
                  </button>

                  {/* Profile & Stats Dropdown Popup (Modeled after Image 2) */}
                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-72 bg-[#1c1917] border border-stone-800 rounded-xl shadow-2xl p-4 text-white z-50 animate-in fade-in zoom-in-95 font-sans">
                      
                      {/* Top Arrow Indicator */}
                      <div className="absolute -top-1.5 right-6 w-3 h-3 bg-[#1c1917] border-t border-l border-stone-800 transform rotate-45" />

                      {/* User Identity Header */}
                      <div className="flex items-center space-x-3 pb-3 border-b border-stone-800">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt="Avatar"
                            className="w-12 h-12 rounded-full object-cover border-2 border-gold-400 shadow-md flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#7a0c0c] text-gold-300 border-2 border-gold-400 flex items-center justify-center text-base font-black font-heading shadow-md flex-shrink-0">
                            {initials}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          {user.role === 'admin' ? (
                            <h3 className="text-sm font-black font-heading truncate text-white">{displayName}</h3>
                          ) : (
                            <ForumName name={displayName} rankTitle={userStats?.myRankTitle} className="text-sm font-black" />
                          )}
                          <div className="text-xs font-bold text-gold-400 font-heading">
                            {user.role === 'admin' ? 'System Administrator' : userStats?.myRankTitle || 'Freshman Contributor'}
                          </div>
                          <div className="text-[10px] text-stone-400 font-mono truncate">
                            {user.student_id || user.email}
                          </div>
                        </div>
                      </div>

                      {/* Personal Academic Stats Section (Minimalist, No Icons) */}
                      {user.role === 'student' && (
                        <div className="py-3 space-y-1.5 text-xs border-b border-stone-800">
                          <div className="flex items-center justify-between text-stone-300">
                            <span className="text-stone-400 font-medium">Posts / Uploads:</span>
                            <span className="font-mono font-bold text-white">{userStats?.myUploadsCount ?? 0}</span>
                          </div>

                          <div className="flex items-center justify-between text-stone-300">
                            <span className="text-stone-400 font-medium">Ratings & Reviews:</span>
                            <span className="font-mono font-bold text-amber-300">
                              {userStats?.myRatingAvg ?? '5.0'} ({userStats?.myReviewsCount ?? 0})
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-stone-300">
                            <span className="text-stone-400 font-medium">Trophy Points:</span>
                            <span className="font-mono font-bold text-gold-400">
                              {userStats?.myPoints ?? 0} pts
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-stone-300">
                            <span className="text-stone-400 font-medium">Downloads Received:</span>
                            <span className="font-mono font-bold text-emerald-400">{userStats?.myDownloadsReceived ?? 0}</span>
                          </div>
                        </div>
                      )}

                      {/* Navigation Actions (Minimal Typography, No Cluttering Icons) */}
                      <div className="pt-2 space-y-1">
                        <button
                          onClick={() => { setDropdownOpen(false); setCurrentView('profile-settings'); }}
                          className="w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-300 hover:bg-stone-800/80 hover:text-white transition-colors text-left"
                        >
                          Account Profile & 2FA
                        </button>

                        {user.role === 'student' && (
                          <>
                            <button
                              onClick={() => { setDropdownOpen(false); setCurrentView('my-uploads'); }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-300 hover:bg-stone-800/80 hover:text-white transition-colors text-left"
                            >
                              My Uploaded Notes
                            </button>

                            <button
                              onClick={() => { setDropdownOpen(false); setCurrentView('cor-management'); }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-300 hover:bg-stone-800/80 hover:text-white transition-colors text-left"
                            >
                              Academic COR & Subjects
                            </button>
                          </>
                        )}

                        <div className="pt-1.5 border-t border-stone-800">
                          <button
                            onClick={() => { setDropdownOpen(false); logout(); }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors text-left"
                          >
                            Sign Out
                          </button>
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentView('login')}
                    className="text-xs font-bold px-3 py-1 rounded text-white hover:bg-brand-800 transition-colors font-heading uppercase tracking-wide"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => setCurrentView('register')}
                    className="text-xs font-black px-3.5 py-1 rounded bg-gold-400 text-brand-950 hover:bg-gold-300 transition-colors shadow-sm uppercase tracking-wide font-heading"
                  >
                    Register
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

    </header>
  );
}
