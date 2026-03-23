import React from 'react';

export default function ProgressTracker({ completed, total }) {
  const pct = total ? Math.round((completed / total) * 100) : 0;
  return (
    <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '.9rem 1.1rem', marginBottom: '1.4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '.55rem' }}>
        <span style={{ fontWeight: 600, fontSize: '.83rem', color: 'var(--text)' }}>Your Progress</span>
        <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{completed} of {total} completed</span>
      </div>
      <div style={{ height: '4px', background: 'var(--surface3)', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg,var(--amber),var(--green))', borderRadius: '2px', transition: 'width .5s ease' }} />
      </div>
      {completed === total && total > 0 && (
        <div style={{ textAlign: 'center', marginTop: '.55rem', fontSize: '.83rem', fontWeight: 600, color: 'var(--green)' }}>🎉 Path complete — well done!</div>
      )}
    </div>
  );
}
