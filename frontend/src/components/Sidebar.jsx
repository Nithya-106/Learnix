import React from 'react';
import { PAGE_ICONS } from '../utils/constants';

export default function Sidebar({ currentPage, onNavigate, currentUser, pathsCount, onLogout, onOpenModal }) {
  return (
    <div className="sidebar">
      <div style={{ padding: '1.5rem 1.25rem 2rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{ width: '2.5rem', height: '2.5rem', borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--cyan))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '1.1rem' }}>🚀</span>
        </div>
        <div>
          <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>LearnPath</div>
          <div style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>AI Roadmaps</div>
        </div>
      </div>

      <div style={{ padding: '0 1rem 1rem' }}>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
          {[
            { id: 'dashboard', icon: '📊', label: 'Dashboard', badge: null },
            { id: 'generate',  icon: '⚡', label: 'Generate',  badge: null },
            { id: 'paths',     icon: '🗂️', label: 'Paths',     badge: pathsCount || 0 },
            { id: 'skillgap',  icon: '🎯', label: 'Skill Gap', badge: null },
            { id: 'doubt',     icon: '💬', label: 'Doubt Solver', badge: null },
            { id: 'projects',  icon: '🛠', label: 'Projects',  badge: null },
            { id: 'settings',  icon: '⚙', label: 'Settings',  badge: null },
          ].map(({ id, icon, label, badge }) => (
            <button key={id} onClick={() => onNavigate(id)}
              style={{ 
                width: '100%', 
                padding: '.85rem 1rem', 
                borderRadius: '12px', 
                background: currentPage === id ? 'var(--primary-dim)' : 'transparent', 
                border: currentPage === id ? `1px solid ${currentPage === id ? 'var(--primary)' : 'transparent'}` : 'none',
                color: currentPage === id ? 'var(--primary)' : 'var(--text-secondary)',
                textAlign: 'left', 
                fontWeight: currentPage === id ? 600 : 500,
                transition: 'all .15s', 
                cursor: 'pointer',
                fontSize: '.92rem',
                display: 'flex',
                alignItems: 'center',
                gap: '.75rem'
              }}>
              <span style={{ fontSize: '1.15rem', minWidth: '1.4rem' }}>{icon}</span>
              <span style={{ flex: 1 }}>{label}</span>
              {badge !== null && badge > 0 && (
                <span style={{ background: 'var(--amber)', color: '#000', borderRadius: '50%', padding: '.2rem .55rem', fontSize: '.7rem', fontWeight: 800, minWidth: '1.4rem', textAlign: 'center' }}>{badge}</span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div style={{ padding: '0 1rem 1.5rem', borderTop: '1px solid var(--border)' }}>
        <button onClick={onLogout}
          style={{ 
            width: '100%', 
            padding: '.85rem 1rem', 
            borderRadius: '12px', 
            background: 'transparent', 
            border: '1px solid var(--border)', 
            color: 'var(--text-secondary)',
            textAlign: 'left', 
            fontWeight: 500,
            transition: 'all .15s', 
            cursor: 'pointer',
            fontSize: '.92rem',
            display: 'flex',
            alignItems: 'center',
            gap: '.75rem'
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--red)'; e.currentTarget.style.color = 'var(--red)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>
          <span style={{ fontSize: '1.15rem' }}>↩</span>
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}

