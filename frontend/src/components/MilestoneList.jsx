import React from 'react';
import { RES_ICONS } from '../utils/constants';

export default function MilestoneList({ milestones, completedOrders, onToggle }) {
  return (
    <div>
      {milestones.map((m, i) => {
        const order = i + 1;
        const done  = completedOrders.has(order);
        return (
          <div key={order} style={{ display: 'flex', gap: '1rem', padding: '1.2rem 0', borderBottom: i < milestones.length - 1 ? '1px solid var(--border)' : 'none' }}>
            {/* Checkbox */}
            <div onClick={() => onToggle(order)} style={{ flexShrink: 0, width: '1.35rem', height: '1.35rem', border: `1.5px solid ${done ? 'var(--amber)' : 'var(--border-bright)'}`, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '.55rem', background: done ? 'var(--amber)' : 'transparent', transition: 'all .2s' }}>
              {done && <span style={{ color: '#000', fontSize: '.7rem', fontWeight: 800 }}>✓</span>}
            </div>
            {/* Number */}
            <div style={{ flexShrink: 0, width: '2.1rem', height: '2.1rem', borderRadius: '7px', background: 'var(--surface2)', border: '1px solid var(--border-bright)', color: 'var(--amber)', fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: '.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{order}</div>
            {/* Body */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: 'Syne,sans-serif', fontSize: '.97rem', fontWeight: 700, color: done ? 'var(--text-muted)' : 'var(--white)', marginBottom: '.3rem', textDecoration: done ? 'line-through' : 'none' }}>{m.title}</div>
              <div style={{ color: 'var(--text-dim)', lineHeight: 1.65, marginBottom: '.7rem', fontSize: '.9rem', opacity: done ? .4 : 1 }}>{m.description}</div>
              {/* Badges */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.4rem', marginBottom: '.75rem' }}>
                <Badge color="amber">⏱ {m.duration_weeks} week{m.duration_weeks !== 1 ? 's' : ''}</Badge>
                {(m.skills_covered || []).map((s, si) => <Badge key={si} color="cyan">🔹 {s}</Badge>)}
              </div>
              {/* Resources */}
              {(m.resources || []).length > 0 && (
                <>
                  <div style={{ fontSize: '.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '.45rem' }}>Resources</div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '.38rem' }}>
                    {m.resources.map((r, ri) => (
                      <li key={ri}>
                        <a href={r.url} target="_blank" rel="noopener noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '.4rem', fontSize: '.83rem', color: 'var(--cyan)', textDecoration: 'none', transition: 'color .15s' }}
                          onMouseEnter={e => e.currentTarget.style.color = 'var(--amber)'}
                          onMouseLeave={e => e.currentTarget.style.color = 'var(--cyan)'}
                        >
                          {RES_ICONS[r.type] || '🔗'} {r.title}
                          <span style={{ background: 'var(--surface3)', border: '1px solid var(--border)', borderRadius: '3px', padding: '.04rem .32rem', fontSize: '.66rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>{r.type}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Badge({ color, children }) {
  const colors = {
    amber: { bg: 'var(--amber-dim)', color: 'var(--amber)', border: 'rgba(245,158,11,0.2)' },
    cyan:  { bg: 'var(--cyan-dim)',  color: 'var(--cyan)',  border: 'rgba(6,182,212,0.2)'   },
  };
  const c = colors[color];
  return <span style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}`, borderRadius: '2rem', padding: '.18rem .62rem', fontSize: '.73rem', fontWeight: 600 }}>{children}</span>;
}

