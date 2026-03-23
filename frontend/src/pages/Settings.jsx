import React from 'react';
import GuestWall from '../components/GuestWall';
import ThemeToggle from '../components/ThemeToggle';


export default function Settings({ currentUser, onOpenModal, onLogout }) {
  if (!currentUser) return <GuestWall icon="⚙" title="Settings" description="Login to manage your account settings." onLogin={() => onOpenModal('login')} onRegister={() => onOpenModal('register')} />;

  return (
    <div style={{ maxWidth: '560px' }}>
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.3rem', fontWeight: 800, color: 'var(--white)' }}>⚙ Settings</div>
        <div style={{ color: 'var(--text-muted)', marginTop: '.1rem', fontSize: '.82rem' }}>Manage your LearnPath account</div>
      </div>

      {/* Profile card */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', marginBottom: '1.4rem' }}>
          <div style={{ width: '4rem', height: '4rem', borderRadius: '50%', background: 'var(--amber-dim)', border: '2px solid rgba(245,158,11,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Syne,sans-serif', fontWeight: 800, fontSize: '1.5rem', color: 'var(--amber)' }}>
            {currentUser.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: '1.1rem', color: 'var(--white)' }}>{currentUser.username}</div>
            <div style={{ fontSize: '.82rem', color: 'var(--text-muted)', marginTop: '.2rem' }}>User ID: {currentUser.user_id}</div>
          </div>
        </div>

        <InfoRow label="Username"  value={currentUser.username} />
        <InfoRow label="User ID"   value={`#${currentUser.user_id}`} />
        <InfoRow label="Account"   value="Free Plan" highlight />
      </div>

      {/* Sign out */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.25rem 1.5rem', marginBottom: '1rem' }}>
        <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, marginBottom: '.35rem', color: 'var(--white)' }}>Theme</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '.5rem' }}>
          <span style={{ fontSize: '.9rem', color: 'var(--text)' }}>Appearance</span>
          <ThemeToggle />
        </div>
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.25rem 1.5rem' }}>
        <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, marginBottom: '.35rem', color: 'var(--white)' }}>Sign Out</div>
        <div style={{ color: 'var(--text-muted)', fontSize: '.86rem', marginBottom: '1rem', lineHeight: 1.5 }}>
          You'll be logged out of your account. Your learning paths will be saved.
        </div>
        <button onClick={onLogout} style={{ padding: '.65rem 1.4rem', background: 'var(--red-dim)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: 'var(--radius-sm)', color: '#fb7185', fontWeight: 700, fontSize: '.9rem', fontFamily: 'DM Sans,sans-serif', cursor: 'pointer', transition: 'all .18s' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.2)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'var(--red-dim)'; }}>
          ⏻ Sign Out
        </button>
      </div>
    </div>
  );
}


function InfoRow({ label, value, highlight }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.65rem 0', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: '.84rem', color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ fontSize: '.84rem', fontWeight: 600, color: highlight ? 'var(--amber)' : 'var(--text)' }}>{value}</span>
    </div>
  );
}
