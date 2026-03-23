import React, { useState, useEffect, useCallback } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { API } from '../utils/constants';
import { authHeaders } from '../utils/auth';
import Skeleton from '../components/Skeleton';

export default function Dashboard({ currentUser, onNavigate }) {
  const [paths, setPaths] = useState([]);
  const [agg, setAgg] = useState({ totalMilestones: 0, completedMilestones: 0, inProgressMilestones: 0, notStartedMilestones: 0, pathStats: [] });
  const [loading, setLoading] = useState(true);

  const loadPaths = useCallback(async () => {
    if (!currentUser) return;
    try {
      const r = await fetch(`${API}/paths`, { headers: authHeaders() });
      const d = await r.json();
      setPaths(d.paths || []);
      try { window.dispatchEvent(new CustomEvent('pathsCount', { detail: { count: (d.paths || []).length } })); } catch {}
      setLoading(false);
    } catch {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => { loadPaths(); }, [loadPaths]);

  useEffect(() => {
    const run = async () => {
      if (!currentUser || !paths?.length) return;
      try {
        const detailPromises = paths.map(p => fetch(`${API}/paths/${p.id}`, { headers: authHeaders() }).then(r => r.json()).catch(() => null));
        const progressPromises = paths.map(p => fetch(`${API}/paths/${p.id}/progress`, { headers: authHeaders() }).then(r => r.json()).catch(() => ({ progress: [] })));
        const [details, progresses] = await Promise.all([Promise.all(detailPromises), Promise.all(progressPromises)]);

        let totalMilestones = 0;
        let completedMilestones = 0;
        let inProgressMilestones = 0;
        let notStartedMilestones = 0;
        const pathStats = [];

        for (let i = 0; i < paths.length; i++) {
          const det = details[i];
          const prog = progresses[i];
          const rawLen = det?.milestones?.length;
          const pathTotal = (typeof rawLen === 'number' && rawLen > 0) ? rawLen : 6;
          const done = Math.min((prog?.progress || []).filter(p => p.completed).length, pathTotal);
          totalMilestones += pathTotal;
          completedMilestones += done;
          if (done === 0) {
            notStartedMilestones += pathTotal;
          } else if (done < pathTotal) {
            inProgressMilestones += (pathTotal - done);
          }
          const status = done === 0 ? 'Not Started' : (done === pathTotal ? 'Completed' : 'In Progress');
          pathStats.push({ id: paths[i].id, name: paths[i].skill_goal, total: pathTotal, done, status, created_at: paths[i].created_at });
        }

        setAgg({ totalMilestones, completedMilestones, inProgressMilestones, notStartedMilestones, pathStats });
      } catch (e) {
        console.error('Dashboard agg error:', e);
      }
    };
    run();
  }, [currentUser, paths]);

  const completedPaths = (agg.pathStats || []).filter(s => s.total > 0 && s.done === s.total).length;
  const inProgressPaths = (agg.pathStats || []).filter(s => s.done > 0 && s.done < s.total).length;

  if (loading) return <Skeleton.Dashboard />;

  return (
    <div style={{ maxWidth: '860px', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ marginBottom: '1rem', width: '100%', paddingRight: '0' }}>
        <div style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)' }}>Good afternoon, {currentUser.username} 👋</div>
        <div style={{ color: 'var(--text-muted)', marginTop: '.1rem', fontSize: '.85rem' }}>Here's your learning overview</div>
      </div>
      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        {[
          { label: 'Paths Created', value: paths.length, icon: '🗂️', color: '#f59e0b', shadow: 'rgba(245,158,11,0.35)', hoverShadow: 'rgba(245,158,11,0.7)' },
          { label: 'In Progress', value: inProgressPaths, icon: '⚡', color: '#6366f1', shadow: 'rgba(99,102,241,0.35)', hoverShadow: 'rgba(99,102,241,0.7)' },
          { label: 'Completed', value: completedPaths, icon: '✅', color: '#10b981', shadow: 'rgba(16,185,129,0.35)', hoverShadow: 'rgba(16,185,129,0.7)' },
        ].map((s, i) => (
          <div 
            key={s.label} 
            style={{ 
              background: 'var(--surface)', 
              border: '1px solid transparent',
              backgroundClip: 'padding-box',
              borderRadius: '12px', 
              padding: '1.1rem', 
              boxShadow: `0 0 0 1.5px ${s.shadow}, 0 4px 16px ${s.shadow.replace('0.35', '0.1')}`,
              transition: 'all 0.2s ease',
              cursor: 'default'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.boxShadow = `0 0 0 1.5px ${s.hoverShadow}, 0 8px 24px ${s.hoverShadow.replace('0.7', '0.2')}`;
              e.currentTarget.style.transform = 'translateY(-3px)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.boxShadow = `0 0 0 1.5px ${s.shadow}, 0 4px 16px ${s.shadow.replace('0.35', '0.1')}`;
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div style={{ fontSize: '1.5rem', marginBottom: '.4rem' }}>{s.icon}</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Continue Where You Left Off */}
      <div style={{
        background: 'var(--surface)',
        border: '1px solid transparent',
        backgroundClip: 'padding-box',
        borderRadius: '14px',
        padding: '1.25rem',
        marginBottom: '1.25rem',
        width: '100%',
        boxSizing: 'border-box',
        boxShadow: '0 0 0 1.5px rgba(99,102,241,0.4), 0 4px 24px rgba(99,102,241,0.1)',
        transition: 'all 0.2s ease'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = '0 0 0 1.5px rgba(245,158,11,0.6), 0 8px 32px rgba(245,158,11,0.2)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = '0 0 0 1.5px rgba(99,102,241,0.4), 0 4px 24px rgba(99,102,241,0.1)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}>
        <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: '1rem', marginBottom: '1rem', color: '#6366f1' }}>
          ▶ Continue Where You Left Off
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: '1rem'
        }}>
          {paths.map(path => {
            const st = agg.pathStats.find(x => x.id === path.id) || { done: 0, total: 6 };
            const pct = st.total > 0 ? Math.round((st.done / st.total) * 100) : 0;
            return (
              <div
                key={path.id}
                style={{
                  background: 'var(--surface-hover)',
                  border: '1px solid var(--border)',
                  borderRadius: '10px',
                  padding: '1rem',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.boxShadow = '0 0 0 1.5px rgba(245,158,11,0.5), 0 4px 16px rgba(245,158,11,0.15)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
                onClick={() => onNavigate('paths')}
              >
                <div style={{ fontWeight: 600, fontSize: '.9rem', color: 'var(--text-primary)', marginBottom: '.5rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {path.skill_goal}
                </div>
                <div style={{ background: 'var(--border)', height: '6px', borderRadius: '3px', width: '100%', overflow: 'hidden', margin: '.4rem 0' }}>
                  <div style={{
                    width: `${pct}%`,
                    height: '6px',
                    borderRadius: '3px',
                    background: 'linear-gradient(90deg, #f59e0b, #10b981)',
                    transition: 'width 0.8s ease'
                  }} />
                </div>
                <div style={{ fontSize: '.78rem', color: 'var(--text-muted)', textAlign: 'right', marginBottom: '.6rem' }}>
                  {st.done}/{st.total}
                </div>
                <button
                  style={{
                    background: 'linear-gradient(135deg, #6366f1, #a855f7, #ec4899)',
                    color: '#fff',
                    fontWeight: 700,
                    width: '100%',
                    padding: '.55rem',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '.82rem',
                    marginTop: '.5rem',
                    transition: 'opacity 0.2s ease'
                  }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
                  onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                >
                  Continue →
                </button>
              </div>
            );
          })}
          {(!paths || paths.length === 0) && (
            <div style={{ color: 'var(--text-muted)', fontSize: '.9rem', textAlign: 'center', padding: '1rem' }}>
              🌱 No active path —
              <button onClick={() => onNavigate('generate')} style={{ background: 'none', border: 'none', color: '#f59e0b', cursor: 'pointer', fontWeight: 600 }}>
                Generate your first learning path
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Learning Progress */}
      <div style={{ 
        marginBottom: '2rem', 
        background: 'var(--surface)', 
        border: '1px solid transparent',
        backgroundClip: 'padding-box',
        borderRadius: 'var(--radius)', 
        padding: '1rem',
        boxShadow: '0 0 0 1.5px rgba(16,185,129,0.4), 0 4px 24px rgba(16,185,129,0.1)',
        transition: 'all 0.2s ease'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = '0 0 0 1.5px rgba(16,185,129,0.7), 0 8px 32px rgba(16,185,129,0.2)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = '0 0 0 1.5px rgba(16,185,129,0.4), 0 4px 24px rgba(16,185,129,0.1)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}>
        <div style={{ fontWeight: 800, color: '#10b981', marginBottom: '.2rem' }}>Learning Progress</div>
        <div style={{ color: 'var(--text-muted)', fontSize: '.8rem', marginBottom: '.75rem' }}>across all your paths</div>

        {paths.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '.88rem', padding: '1.25rem 0' }}>📊 No paths yet — generate one to see your progress</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ position: 'relative', width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Completed', value: agg.completedMilestones },
                      { name: 'In Progress', value: agg.inProgressMilestones },
                      { name: 'Not Started', value: agg.notStartedMilestones },
                    ]}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    stroke="var(--surface)"
                    paddingAngle={1}
                    labelLine={false}
                  >
                    <Cell key="c" fill="#10b981" />
                    <Cell key="ip" fill="#f59e0b" />
                    <Cell key="ns" fill="#192436" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -60%)', textAlign: 'center', pointerEvents: 'none' }}>
                <div style={{ fontWeight: 800, color: 'var(--white)', fontSize: '1.4rem' }}>
                  {agg.totalMilestones === 0 ? 0 : Math.round((agg.completedMilestones / agg.totalMilestones) * 100)}%
                </div>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 800, color: 'var(--white)', marginBottom: '.5rem' }}>📋 Path Breakdown</div>
              {agg.pathStats.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '.9rem' }}>No paths yet</div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
                    {paths.slice(0, 5).map(p => {
                      const st = agg.pathStats.find(x => x.id === p.id) || { done: 0, total: 6, status: 'Not Started' };
                      const dot = st.status === 'Completed' ? '#10b981' : (st.done > 0 ? '#f59e0b' : '#192436');
                      return (
                        <div key={p.id}
                          onClick={() => onNavigate && onNavigate('paths')}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '.6rem .8rem', borderRadius: 8, cursor: 'pointer', transition: 'background .15s' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#131d2e'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', minWidth: 0 }}>
                            <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: dot, border: dot === '#192436' ? '1px solid var(--border)' : 'none' }} />
                            <span style={{ color: 'var(--white)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.skill_goal}</span>
                          </div>
                          <span style={{ color: 'var(--text-muted)', fontSize: '.85rem' }}>{st.done}/{st.total} done</span>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ marginTop: '.6rem', color: 'var(--text-muted)', fontSize: '.85rem' }}>
                    <span style={{ color: '#10b981', marginRight: '.5rem' }}>✅ {completedPaths} completed</span>
                    <span style={{ color: 'var(--amber)', marginRight: '.5rem' }}>🔄 {inProgressPaths} in progress</span>
                    <span>⭕ {(paths.length - completedPaths - inProgressPaths)} not started</span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

