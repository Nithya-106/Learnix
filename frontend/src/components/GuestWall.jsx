import React from 'react';

export default function GuestWall({ icon, title, description, onLogin, onRegister }) {
  return (
    <div style={{ textAlign: 'center', padding: '3rem 1.5rem', maxWidth: '420px', margin: '0 auto' }}>
      <div style={{ width: '4rem', height: '4rem', borderRadius: '50%', background: 'var(--surface2)', border: '1px solid var(--border-bright)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', margin: '0 auto 1.25rem' }}>{icon}</div>
      <h2 style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.25rem', fontWeight: 700, color: 'var(--white)', marginBottom: '.4rem' }}>{title}</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '.9rem', lineHeight: 1.6 }}>{description}</p>
      <div style={{ display: 'flex', gap: '.75rem', justifyContent: 'center' }}>
        <Btn onClick={onLogin} primary>Login</Btn>
        {onRegister && <Btn onClick={onRegister}>Create Account</Btn>}
      </div>
    </div>
  );
}

function Btn({ onClick, primary, children }) {
  return (
    <button onClick={onClick} style={{ padding: '.65rem 1.5rem', borderRadius: 'var(--radius-sm)', background: primary ? 'var(--amber)' : 'var(--surface3)', color: primary ? '#000' : 'var(--text)', border: primary ? 'none' : '1px solid var(--border-bright)', fontSize: '.9rem', fontWeight: 600, fontFamily: 'DM Sans,sans-serif', cursor: 'pointer', transition: 'all .2s' }}>
      {children}
    </button>
  );
}
