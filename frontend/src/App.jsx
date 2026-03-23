import React, { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { getStoredUser } from './utils/auth';
import Sidebar from './components/Sidebar';
import Hero from './components/Hero';
import GuestWall from './components/GuestWall';
import AuthModal from './components/AuthModal';
import Dashboard from './pages/Dashboard';
import Generate from './pages/Generate';
import MyPaths from './pages/MyPaths';
import SkillGap from './pages/SkillGap';
import DoubtSolver from './pages/DoubtSolver';
import Projects from './pages/Projects';
import Settings from './pages/Settings';

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  generate: 'Generate Path',
  paths: 'My Paths',
  skillgap: 'Skill Gap',
  doubt: 'Doubt Solver',
  projects: 'Projects',
  settings: 'Settings',
};

export default function App() {
  const { currentUser, init, login, register, logout } = useAuth();
  const [page, setPage] = useState('dashboard');
  const [modal, setModal] = useState(null);
  const [pathsCount, setPathsCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Init from localStorage on mount
  useEffect(() => {
    const stored = getStoredUser();
    if (stored) init();
  }, [init]);

  // Listen for paths count updates from pages and update sidebar badge
  useEffect(() => {
    const handler = (e) => {
      const c = e?.detail?.count;
      if (typeof c === 'number' && c >= 0) setPathsCount(c);
    };
    window.addEventListener('pathsCount', handler);
    return () => window.removeEventListener('pathsCount', handler);
  }, []);

  const navigate = (p) => { 
    setPage(p); 
  };

  const handleLogout = async () => {
    await logout();
    setPage('dashboard');
  };

  const handleLogin = async (id, pw) => { 
    await login(id, pw);           
    setModal(null); 
  };
  const handleRegister = async (u, e, pw) => { 
    await register(u, e, pw);      
    setModal(null); 
  };

  const PAGES = { 
    dashboard: Dashboard, 
    generate: Generate, 
    paths: MyPaths, 
    skillgap: SkillGap, 
    doubt: DoubtSolver, 
    projects: Projects, 
    settings: Settings 
  };
  const PageComponent = PAGES[page] || Dashboard;

  if (!currentUser) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        background: 'linear-gradient(135deg, var(--primary), #60a5fa)', 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        padding: '2rem 1rem', 
        textAlign: 'center', 
        color: 'white' 
      }}>
        <h1 style={{
          fontFamily: 'Space Grotesk', 
          fontSize: 'clamp(3rem, 8vw, 6rem)', 
          fontWeight: 700, 
          lineHeight: 1.1, 
          marginBottom: '1.5rem',
          letterSpacing: '-0.02em',
          textShadow: '0 4px 20px rgba(0,0,0,0.3)'
        }}>Master Learning</h1>
        <p style={{ fontSize: 'clamp(1.125rem, 3vw, 1.5rem)', marginBottom: '3rem', lineHeight: 1.6, opacity: 0.95 }}>
          AI-powered personalized paths, progress tracking, skill gap analysis
        </p>
        <button onClick={() => setModal('register')} style={{
          background: 'white',
          color: 'var(--primary)',
          padding: '1.25rem 3rem',
          fontSize: '1.125rem',
          fontWeight: 600,
          borderRadius: 'var(--radius)',
          border: 'none',
          boxShadow: 'var(--shadow-lg), 0 20px 40px rgba(0,0,0,0.1)',
          cursor: 'pointer',
          transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
          letterSpacing: '0.025em'
        }}>
          🚀 Generate Path
        </button>
        <AuthModal
          isOpen={!!modal}
          defaultTab={modal || 'register'}
          onClose={() => setModal(null)}
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      overflow: 'hidden',
      background: 'var(--bg)'
    }}>
      {/* Sidebar — sits beside content, not on top */}
      <div style={{
        width: sidebarOpen ? '280px' : '0',
        minWidth: sidebarOpen ? '280px' : '0',
        overflow: 'hidden',
        transition: 'width 0.3s ease, minWidth 0.3s ease',
        flexShrink: 0,
        height: '100vh',
        position: 'relative',
        zIndex: 10
      }}>
        <Sidebar
          currentPage={page}
          onNavigate={navigate}
          currentUser={currentUser}
          pathsCount={pathsCount}
          onLogout={handleLogout}
          onOpenModal={(tab) => setModal(tab)}
        />
      </div>

      {/* Main content area */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        minWidth: 0
      }}>
        {/* Topbar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          padding: '.75rem 2rem',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          zIndex: 40
        }}>
          {/* Hamburger button */}
          <button
            onClick={() => setSidebarOpen(prev => !prev)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1.2rem',
              color: 'var(--text)',
              padding: '.4rem',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {sidebarOpen ? '✕' : '☰'}
          </button>

          {/* Page title */}
          <div className="heading-2">{PAGE_TITLES[page] || 'Dashboard'}</div>
        </div>

        {/* Page content */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1.5rem 2rem',
          boxSizing: 'border-box'
        }}>
          <PageComponent
            currentUser={currentUser}
            onNavigate={navigate}
            onOpenModal={(tab) => setModal(tab)}
            onLogout={handleLogout}
            pathsCount={pathsCount}
          />
        </div>
      </div>

      {/* Auth modal */}
      <AuthModal
        isOpen={!!modal}
        defaultTab={modal || 'login'}
        onClose={() => setModal(null)}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    </div>
  );
};

