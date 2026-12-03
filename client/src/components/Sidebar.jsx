import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Search,
  UploadCloud,
  FolderArchive,
  History,
  User,
  Users,
  CheckSquare,
  Database,
  Activity,
  Lock,
  Archive,
  HardDrive,
  Layers,
  ChevronRight,
  MessageSquare,
  FileCheck
} from 'lucide-react';

export default function Sidebar({ currentView, setCurrentView }) {
  const { user } = useAuth();
  if (!user) return null;

  const isAdmin = user.role === 'admin';

  const studentLinks = [
    { id: 'student-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'cor-management', label: 'Academic COR & Subjects', icon: FileCheck },
    { id: 'resource-catalog', label: 'Browse Academic Catalog', icon: Search },
    { id: 'shoutbox', label: 'Campus Shoutbox', icon: MessageSquare },
    { id: 'upload-resource', label: 'Upload Study Material', icon: UploadCloud },
    { id: 'my-uploads', label: 'My Uploaded Notes', icon: FolderArchive },
    { id: 'download-history', label: 'Download History', icon: History },
    { id: 'profile-settings', label: 'Account Profile', icon: User },
  ];

  const adminLinks = [
    { id: 'admin-dashboard', label: 'Executive Overview', icon: LayoutDashboard },
    { id: 'admin-users', label: '01 User Management', icon: Users },
    { id: 'admin-moderation', label: '02 Resource Moderation', icon: CheckSquare },
    { id: 'admin-database', label: '03 Database Management', icon: Database },
    { id: 'admin-monitoring', label: '04 System Monitoring', icon: Activity },
    { id: 'admin-security', label: '05 Security Management', icon: Lock },
    { id: 'admin-backups', label: '06 Backup & Recovery', icon: Archive },
    { id: 'admin-storage', label: '07 Storage Management', icon: HardDrive },
    { id: 'admin-content', label: '08 Content Management', icon: Layers },
  ];

  return (
    <aside className="w-64 bg-[#450a0a] border-r border-[#600d0d] flex flex-col flex-shrink-0 sticky top-[112px] h-[calc(100vh-112px)] text-white shadow-inner z-20">
      
      {/* Role Banner with EARIST Gold Accents */}
      <div className="p-4 border-b border-[#600d0d] bg-[#330505]">
        <div className="text-[10px] font-mono uppercase tracking-wider text-gold-400 font-bold">
          Navigation Workspace
        </div>
        <div className="text-xs font-bold text-white mt-0.5 flex items-center justify-between">
          <span className="uppercase tracking-wide">{isAdmin ? 'Administrator Suite' : 'Student Portal'}</span>
          {isAdmin ? (
            <span className="w-2.5 h-2.5 rounded-full bg-gold-400 ring-2 ring-gold-500/30"></span>
          ) : (
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-emerald-500/30"></span>
          )}
        </div>
      </div>

      {/* Nav List */}
      <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
        {isAdmin ? (
          <>
            <div className="px-3 py-1.5 text-[10px] font-mono tracking-wider text-gold-300 font-bold uppercase">
              System Admin (01–08)
            </div>
            {adminLinks.map((item) => {
              const Icon = item.icon;
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold transition-all text-left ${
                    active
                      ? 'bg-brand-700 text-white shadow-sm border-l-4 border-gold-400 pl-2.5'
                      : 'text-red-100/80 hover:bg-[#5c0e0e] hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-gold-300' : 'text-red-300'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {active && <ChevronRight className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />}
                </button>
              );
            })}

            <div className="pt-4 px-3 py-1 text-[10px] font-mono tracking-wider text-gold-300 font-bold uppercase">
              Community & Catalog
            </div>
            <button
              onClick={() => setCurrentView('resource-catalog')}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all text-left ${
                currentView === 'resource-catalog'
                  ? 'bg-brand-700 text-white border-l-4 border-gold-400 pl-2.5'
                  : 'text-red-100/70 hover:bg-[#5c0e0e] hover:text-white'
              }`}
            >
              <Search className="w-4 h-4 text-gold-300" />
              <span>Browse as Student</span>
            </button>
            <button
              onClick={() => setCurrentView('shoutbox')}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all text-left ${
                currentView === 'shoutbox'
                  ? 'bg-brand-700 text-white border-l-4 border-gold-400 pl-2.5'
                  : 'text-red-100/70 hover:bg-[#5c0e0e] hover:text-white'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-gold-300" />
              <span>Campus Shoutbox</span>
            </button>
          </>
        ) : (
          <>
            <div className="px-3 py-1.5 text-[10px] font-mono tracking-wider text-gold-300 font-bold uppercase">
              Student Modules
            </div>
            {studentLinks.map((item) => {
              const Icon = item.icon;
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold transition-all text-left ${
                    active
                      ? 'bg-brand-700 text-white shadow-sm border-l-4 border-gold-400 pl-2.5'
                      : 'text-red-100/80 hover:bg-[#5c0e0e] hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-gold-300' : 'text-red-300'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {active && <ChevronRight className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />}
                </button>
              );
            })}
          </>
        )}
      </nav>

      {/* Institutional Footer */}
      <div className="p-3.5 border-t border-[#600d0d] bg-[#2e0505] text-[10px] text-red-200/70 flex items-center justify-between">
        <div>
          <div className="font-bold text-gold-400">EARIST CCS • 2026</div>
          <div>Systems Analysis & Design</div>
        </div>
        <div className="w-2 h-2 rounded-full bg-gold-500"></div>
      </div>

    </aside>
  );
}
