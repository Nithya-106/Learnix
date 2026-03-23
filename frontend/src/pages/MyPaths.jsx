import React, { useState, useEffect, useCallback } from 'react';
import { API, LEVEL_LABELS } from '../utils/constants';
import { authHeaders } from '../utils/auth';
import GuestWall from '../components/GuestWall';
import MilestoneList from '../components/MilestoneList';
import ProgressTracker from '../components/ProgressTracker';
import QuizModal from '../components/QuizModal';

const FILTERS = [
  { id: 'all',          label: 'All' },
  { id: 'completed',    label: 'Completed' },
  { id: 'inprogress',   label: 'In Progress' },
  { id: 'notstarted',   label: 'Not Started' },
];

export default function MyPaths({ currentUser, onOpenModal, onNavigate }) {
  const [paths, setPaths]           = useState([]);
  const [loading, setLoading]       = useState(false);
  const [filter, setFilter]         = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [detail, setDetail]         = useState(null);
  const [detailLoading, setDL]      = useState(false);
  const [progress, setProgress]     = useState(new Map());
  const [quiz, setQuiz]             = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const r = await fetch(`${API}/paths`, { headers: authHeaders() });
      const d = await r.json();
      setPaths(d.paths || []);
      try { window.dispatchEvent(new CustomEvent('pathsCount', { detail: { count: (d.paths || []).length } })); } catch {}
    } catch {}
    setLoading(false);
  }, [currentUser]);

  useEffect(() => { load(); }, [load]);

  const expand = async (id) => {
    if (expandedId === id) { setExpandedId(null); setDetail(null); return; }
    setExpandedId(id); setDetail(null); setDL(true);
    try {
      const [pr, pg] = await Promise.all([
        fetch(`${API}/paths/${id}`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${API}/paths/${id}/progress`, { headers: authHeaders() }).then(r => r.json()),
      ]);
      setDetail(pr);
      setProgress(new Map((pg.progress || []).filter(p => p.completed).map(p => [p.milestone_order, true])));
    } catch {}
    setDL(false);
  };

  const continuePath = (id) => {
    try {
      window.dispatchEvent(new CustomEvent('loadPath', { detail: { pathId: id } }));
    } catch {}
    if (onNavigate) onNavigate('dashboard');
  };

  const deletePath = async (id) => {
    if (!window.confirm('Delete this path?')) return;
    setDeletingId(id);
    await fetch(`${API}/paths/${id}`, { method: 'DELETE', headers: authHeaders() });
    setPaths(p => {
      const np = p.filter(x => x.id !== id);
      try { window.dispatchEvent(new CustomEvent('pathsCount', { detail: { count: np.length } })); } catch {}
      return np;
    });
    if (expandedId === id) { setExpandedId(null); setDetail(null); }
    setDeletingId(null);
  };

  const handleToggle = (order) => {
    if (progress.has(order)) {
      const m = new Map(progress); m.delete(order); setProgress(m);
      fetch(`${API}/paths/${expandedId}/progress`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ milestone_order: order, completed: false }) });
    } else {
      const ms = detail?.milestones?.[order - 1];
      setQuiz({ order, title: ms?.title || '' });
    }
  };

  const handleQuizPass = async () => {
    if (!quiz) return;
    const m = new Map(progress); m.set(quiz.order, true); setProgress(m);
    await fetch(`${API}/paths/${expandedId}/progress`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ milestone_order: quiz.order, completed: true }) });
    setQuiz(null);
  };

  const repairMilestones = async (id) => {
    try {
      await fetch(`${API}/paths/${id}/repair_milestones`, { method: 'POST', headers: authHeaders() });
      await expand(id); // reload details
    } catch {}
  };

  if (!currentUser) return <GuestWall icon="🗂" title="Your Paths" description="Login to see all your learning paths." onLogin={() => onOpenModal('login')} onRegister={() => onOpenModal('register')} />;

  const filtered = paths.filter(p => {
    if (filter === 'all') return true;
    return filter === 'completed'  ? p.status === 'completed'
         : filter === 'inprogress' ? p.status === 'in_progress'
         : p.status !== 'completed' && p.status !== 'in_progress';
  });

  return (
    <div style={{ maxWidth: '820px' }}>
      <div className="heading-2" style={{ marginBottom: '0.5rem' }}>🗂 My Learning Paths</div>
      <p className="body-lg" style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>{paths.length} path{paths.length !== 1 ? 's' : ''} total</p>

      <div className="grid-responsive" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', marginBottom: '2rem' }}>
        {FILTERS.map(f => (
          <div key={f.id} onClick={() => setFilter(f.id)}
            className="stat-card"
            style={{ cursor: 'pointer', textAlign: 'center' }}>
            {f.label}
          </div>
        ))}
      </div>

      {loading ? <Loader /> : filtered.length === 0 ? <Empty /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
          {filtered.map(p => (
            <div key={p.id}>
              <div className="card">
                {/* Card header */}
                <div onClick={() => expand(p.id)} className="stat-card" style={{ cursor: 'pointer' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, color: 'var(--white)', marginBottom: '.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.skill_goal}</div>
                    <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <LevelBadge level={p.current_level} />
                      <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>{new Date(p.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', flexShrink: 0 }}>
                    <button onClick={e => { e.stopPropagation(); continuePath(p.id); }}
                      style={{ background: 'var(--amber)', color: '#000', border: 'none', borderRadius: 'var(--radius-sm)', padding: '.4rem .8rem', fontWeight: 700, fontSize: '.82rem', cursor: 'pointer' }}>
                      Continue
                    </button>
                    <button onClick={e => { e.stopPropagation(); deletePath(p.id); }}
                      disabled={deletingId === p.id}
                      style={{ background: 'none', border: 'none', cursor: deletingId === p.id ? 'not-allowed' : 'pointer', color: 'var(--text-muted)', fontSize: '1rem', padding: '.25rem', transition: 'color .15s' }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>🗑</button>
                    <span style={{ color: 'var(--text-muted)', fontSize: '.9rem', transition: 'transform .2s', display: 'inline-block', transform: expandedId === p.id ? 'rotate(90deg)' : 'rotate(0)' }}>›</span>
                  </div>
                </div>

                {/* Expanded detail */}
                {expandedId === p.id && (
                  <div style={{ borderTop: '1px solid var(--border)', padding: '1.25rem' }}>
                    {detailLoading ? <Loader /> : detail ? (
                      (detail.milestones?.length || 0) === 0 ? (
                        <div style={{ color: 'var(--text-muted)', fontSize: '.9rem' }}>
                          No milestones available for this path.
                          <div style={{ marginTop: '.6rem', display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                            <button onClick={() => repairMilestones(expandedId)} style={{ background: 'var(--amber)', color: '#000', border: 'none', borderRadius: 'var(--radius-sm)', padding: '.45rem .9rem', fontWeight: 700, cursor: 'pointer' }}>Fix milestones</button>
                            <button onClick={() => continuePath(expandedId)} style={{ background: 'var(--surface2)', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius-sm)', padding: '.45rem .9rem', color: 'var(--text)', fontWeight: 600, cursor: 'pointer' }}>Continue on Dashboard</button>
                            <button onClick={() => onNavigate && onNavigate('generate')} style={{ background: 'transparent', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius-sm)', padding: '.45rem .9rem', color: 'var(--text-muted)', fontWeight: 600, cursor: 'pointer' }}>Regenerate New Path</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <ProgressTracker completed={detail.milestones?.filter((_, i) => progress.has(i + 1)).length || 0} total={detail.milestones?.length || 0} />
                          <MilestoneList milestones={detail.milestones || []} completedOrders={progress} onToggle={handleToggle} />
                        </>
                      )
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <QuizModal isOpen={!!quiz} pathId={expandedId} milestoneOrder={quiz?.order} milestoneTitle={quiz?.title} onClose={() => setQuiz(null)} onPass={handleQuizPass} />
    </div>
  );
}

function LevelBadge({ level }) {
  return <span style={{ background: 'var(--surface2)', border: '1px solid var(--border-bright)', borderRadius: '2rem', padding: '.1rem .55rem', fontSize: '.72rem', fontWeight: 600, color: 'var(--text-muted)' }}>{LEVEL_LABELS[level] || level}</span>;
}

function Loader() { return <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Loading…</div>; }
function Empty()  { return <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', background: 'var(--surface)', border: '1px dashed var(--border-bright)', borderRadius: 'var(--radius)' }}>No paths match this filter.</div>; }
