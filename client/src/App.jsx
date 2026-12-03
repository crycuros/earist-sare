import React, { useState, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import OneLineLoader from './components/OneLineLoader';

// Auth Views
import Login from './views/auth/Login';
import Register from './views/auth/Register';

// Student Views
import StudentDashboard from './views/student/StudentDashboard';
import ResourceCatalog from './views/student/ResourceCatalog';
import ResourceDetails from './views/student/ResourceDetails';
import UploadResource from './views/student/UploadResource';
import MyUploads from './views/student/MyUploads';
import DownloadHistory from './views/student/DownloadHistory';
import ProfileSettings from './views/student/ProfileSettings';
import Shoutbox from './views/student/Shoutbox';
import CorManagement from './views/student/CorManagement';

// Administrator Views (Modules 01 - 08)
import AdminDashboard from './views/admin/AdminDashboard';
import UserManagement from './views/admin/UserManagement';
import ResourceModeration from './views/admin/ResourceModeration';
import DatabaseManagement from './views/admin/DatabaseManagement';
import SystemMonitoring from './views/admin/SystemMonitoring';
import SecurityManagement from './views/admin/SecurityManagement';
import BackupRecovery from './views/admin/BackupRecovery';
import StorageManagement from './views/admin/StorageManagement';
import ContentManagement from './views/admin/ContentManagement';

function MainLayout() {
  const { user, loading } = useAuth();
  const [currentView, setCurrentView] = useState('login');
  const [selectedResourceId, setSelectedResourceId] = useState(null);
  const [isNavigating, setIsNavigating] = useState(false);

  // Snappy view transition
  const handleSetView = (nextView) => {
    if (nextView !== currentView) {
      setIsNavigating(true);
      setCurrentView(nextView);
      setTimeout(() => {
        setIsNavigating(false);
      }, 250);
    }
  };

  // Sync initial view based on role
  useEffect(() => {
    if (user) {
      if (currentView === 'login' || currentView === 'register') {
        handleSetView(user.role === 'admin' ? 'admin-dashboard' : 'student-dashboard');
      }
    } else {
      if (currentView !== 'register') {
        handleSetView('login');
      }
    }
  }, [user]);

  // Initialize Lenis Smooth Scrolling Plugin
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
      infinite: false,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    const rafId = requestAnimationFrame(raf);

    // Smooth reset to top on page navigation
    lenis.scrollTo(0, { immediate: true });

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [currentView]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-950 flex flex-col items-center justify-center text-white font-mono text-xs">
        <OneLineLoader isPageChanging={true} />
        <img src="/earist-logo.png" alt="EARIST" className="w-16 h-16 mb-4 animate-pulse" />
        <div className="font-bold uppercase tracking-wider text-gold-400">Loading EARIST Portal...</div>
      </div>
    );
  }

  // Unauthenticated screens (Login & Register - Fullscreen Clear Campus View)
  if (!user) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 overflow-hidden font-sans">
        <OneLineLoader isPageChanging={isNavigating} />

        {/* Campus Background Image with balanced soft blur */}
        <div
          className="absolute inset-0 bg-cover bg-center filter blur-[3.5px] scale-105 -z-10"
          style={{ backgroundImage: `url('/earist-campus.jpg')` }}
        />
        {/* Subtle Atmospheric Overlay (Keeps building recognizable while giving card depth) */}
        <div className="absolute inset-0 bg-slate-950/30 -z-10" />

        <main className="w-full flex items-center justify-center z-10 py-6">
          {currentView === 'register' ? (
            <Register setCurrentView={handleSetView} />
          ) : (
            <Login setCurrentView={handleSetView} />
          )}
        </main>
      </div>
    );
  }

  // Render view router
  const renderContent = () => {
    switch (currentView) {
      // Student Views
      case 'student-dashboard':
        return <StudentDashboard setCurrentView={handleSetView} setSelectedResourceId={setSelectedResourceId} />;
      case 'cor-management':
        return <CorManagement setCurrentView={handleSetView} setSelectedResourceId={setSelectedResourceId} />;
      case 'resource-catalog':
        return <ResourceCatalog setCurrentView={handleSetView} setSelectedResourceId={setSelectedResourceId} />;
      case 'resource-details':
        return <ResourceDetails resourceId={selectedResourceId} setCurrentView={handleSetView} />;
      case 'upload-resource':
        return <UploadResource setCurrentView={handleSetView} />;
      case 'my-uploads':
        return <MyUploads setCurrentView={handleSetView} setSelectedResourceId={setSelectedResourceId} />;
      case 'download-history':
        return <DownloadHistory setCurrentView={handleSetView} setSelectedResourceId={setSelectedResourceId} />;
      case 'shoutbox':
        return <Shoutbox />;
      case 'profile-settings':
        return <ProfileSettings setCurrentView={handleSetView} />;

      // Admin Suite (01 - 08)
      case 'admin-dashboard':
        return <AdminDashboard setCurrentView={handleSetView} />;
      case 'admin-users':
        return <UserManagement />;
      case 'admin-moderation':
        return <ResourceModeration setSelectedResourceId={setSelectedResourceId} setCurrentView={handleSetView} />;
      case 'admin-database':
        return <DatabaseManagement />;
      case 'admin-monitoring':
        return <SystemMonitoring />;
      case 'admin-security':
        return <SecurityManagement />;
      case 'admin-backups':
        return <BackupRecovery />;
      case 'admin-storage':
        return <StorageManagement />;
      case 'admin-content':
        return <ContentManagement />;

      default:
        return user.role === 'admin' ? (
          <AdminDashboard setCurrentView={handleSetView} />
        ) : (
          <StudentDashboard setCurrentView={handleSetView} setSelectedResourceId={setSelectedResourceId} />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans relative">
      <OneLineLoader isPageChanging={isNavigating} />
      <Navbar currentView={currentView} setCurrentView={handleSetView} />
      <div className="flex-1 flex min-h-[calc(100vh-112px)]">
        <Sidebar currentView={currentView} setCurrentView={handleSetView} />
        <main className={`flex-1 p-6 max-w-7xl mx-auto w-full min-w-0 transition-opacity duration-200 ${isNavigating ? 'opacity-70' : 'opacity-100'}`}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
