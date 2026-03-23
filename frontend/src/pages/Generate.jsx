import React, { useState, useRef } from 'react';
import { API, LEVEL_LABELS, RES_ICONS } from '../utils/constants';
import { authHeaders } from '../utils/auth';
import MilestoneList from '../components/MilestoneList';
import ProgressTracker from '../components/ProgressTracker';
import QuizModal from '../components/QuizModal';

const LEVELS = Object.keys(LEVEL_LABELS);

export default function Generate({ currentUser }) {
  const [goal, setGoal]         = useState('');
  const [level, setLevel]       = useState('complete_beginner');
  const [loading, setLoading]   = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult]     = useState(null);
  const [error, setError]       = useState('');
  const [completedOrders, setCompleted] = useState(new Map());
  const [quiz, setQuiz]         = useState(null);
  const [listening, setListening] = useState(false);
  const recogRef = useRef(null);

  const startMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Speech recognition not supported in this browser.'); return; }
    const r = new SR(); r.lang = 'en-US'; r.interimResults = false;
    r.onresult = (e) => { setGoal(g => g + (g ? ' ' : '') + e.results[0][0].transcript); };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recogRef.current = r; r.start(); setListening(true);
  };

  const stopMic = () => { recogRef.current?.stop(); setListening(false); };

  const generate = async () => {
    if (!goal.trim()) { setError('Please describe what you want to learn.'); return; }
    setError(''); setResult(null); setLoading(true); setProgress(0); setCompleted(new Map());
    const timer = setInterval(() => setProgress(p => Math.min(p + 3, 85)), 400);
    try {
      const r = await fetch(`${API}/generate`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ skill_goal: goal.trim(), current_level: level }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Failed to generate');
      clearInterval(timer); setProgress(100);
      setTimeout(() => { setResult(d); setLoading(false); }, 300);
    } catch (e) {
      clearInterval(timer); setError(e.message); setLoading(false); setProgress(0);
    }
  };

  const handleToggle = (order) => {
    if (completedOrders.has(order)) {
      const m = new Map(completedOrders); m.delete(order); setCompleted(m);
      if (result?.path_id) fetch(`${API}/paths/${result.path_id}/progress`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ milestone_order: order, completed: false }) });
    } else {
      const m = result?.milestones?.[order - 1];
      setQuiz({ order, title: m?.title || '' });
    }
  };

  const handleQuizPass = async () => {
    if (!quiz) return;
    const m = new Map(completedOrders); m.set(quiz.order, true); setCompleted(m);
    if (result?.path_id) await fetch(`${API}/paths/${result.path_id}/progress`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ milestone_order: quiz.order, completed: true }) });
    setQuiz(null);
  };

  const completedCount = result?.milestones ? result.milestones.filter((_, i) => completedOrders.has(i + 1)).length : 0;

  return (
    <div style={{ maxWidth: '820px' }}>
      <div className="heading-2" style={{ marginBottom: '0.5rem' }}>⚡ Generate Learning Path</div>
      <p className="body-lg" style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Describe your goal and get a personalized AI roadmap in seconds</p>

      {/* Input card */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        {/* Goal input */}
        <div style={{ marginBottom: '1.4rem' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '.9rem', marginBottom: '.55rem', color: 'var(--text)' }}>What do you want to learn?</label>
          <div style={{ position: 'relative' }}>
            <textarea
              value={goal} onChange={e => setGoal(e.target.value)} rows={3}
              placeholder="e.g. Learn React from scratch, Master machine learning, Become a data analyst…"
              style={{ width: '100%', padding: '.9rem 3.2rem .9rem 1rem', background: 'var(--surface2)', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius-sm)', color: 'var(--text)', fontFamily: 'DM Sans,sans-serif', fontSize: '.93rem', resize: 'vertical', outline: 'none', lineHeight: 1.6, minHeight: '80px' }}
            />
            <button onClick={listening ? stopMic : startMic}
              title={listening ? 'Stop recording' : 'Voice input'}
              style={{ position: 'absolute', right: '.65rem', top: '.65rem', background: listening ? 'rgba(244,63,94,0.15)' : 'var(--surface3)', border: `1px solid ${listening ? 'var(--red)' : 'var(--border-bright)'}`, borderRadius: '50%', width: '2rem', height: '2rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', color: listening ? 'var(--red)' : 'var(--text-muted)', animation: listening ? 'pulseMic 1s infinite' : 'none' }}>
              🎤
            </button>
          </div>
        </div>

        {/* Level selector */}
        <div style={{ marginBottom: '1.4rem' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '.9rem', marginBottom: '.55rem', color: 'var(--text)' }}>Current Experience Level</label>
          <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
            {LEVELS.map(l => (
              <div key={l} onClick={() => setLevel(l)}
                style={{ padding: '.55rem 1rem', borderRadius: '2rem', cursor: 'pointer', fontSize: '.84rem', fontWeight: 600, transition: 'all .18s', border: `1.5px solid ${level === l ? 'var(--amber)' : 'var(--border-bright)'}`, background: level === l ? 'var(--amber-dim)' : 'var(--surface2)', color: level === l ? 'var(--amber)' : 'var(--text-muted)', userSelect: 'none' }}>
                {LEVEL_LABELS[l]}
              </div>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: 'var(--radius-sm)', padding: '.75rem 1rem', fontSize: '.87rem', color: '#fb7185', marginBottom: '1rem' }}>{error}</div>}

        {/* Progress bar */}
        {loading && (
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '.4rem', fontSize: '.78rem', color: 'var(--text-muted)' }}>
              <span>🤖 AI is generating your roadmap…</span>
              <span>{progress}%</span>
            </div>
            <div style={{ height: '4px', background: 'var(--surface3)', borderRadius: '2px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg,var(--amber),var(--cyan))', borderRadius: '2px', transition: 'width .4s ease' }} />
            </div>
          </div>
        )}

        <button className="btn btn-primary w-full" onClick={generate} disabled={loading || !currentUser}>
          {loading ? (
            <>
              <div style={{ width: '1rem', height: '1rem', border: '2px solid rgba(255,255,255,0.2)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin .65s linear infinite' }} />
              {' '}Generating…
            </>
          ) : '⚡ Generate My Roadmap'}
        </button>
        {!currentUser && <div style={{ textAlign: 'center', marginTop: '.6rem', fontSize: '.8rem', color: 'var(--text-muted)' }}>Login required to generate paths</div>}
      </div>

      {/* Results */}
      {result && (
        <div style={{ animation: 'fadeUp .4s ease' }}>
          <div style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.1rem', fontWeight: 700, color: 'var(--white)', marginBottom: '1rem' }}>
            ✅ Your Learning Roadmap: <span style={{ color: 'var(--amber)' }}>{goal}</span>
          </div>

          <ProgressTracker completed={completedCount} total={result.milestones?.length || 0} />

        

          <MilestoneList milestones={result.milestones || []} completedOrders={completedOrders} onToggle={handleToggle} />

          {/* Kaggle Courses */}
          {(result.kaggle_courses || []).length > 0 && (
            <div style={{ marginTop: '1.5rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.2rem 1.4rem' }}>
              <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: '.93rem', color: 'var(--white)', marginBottom: '.9rem' }}>📚 Recommended Courses from Dataset</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
                {result.kaggle_courses.map((c, i) => (
                  <a key={i} href={c.url} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.7rem 1rem', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', transition: 'all .18s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--amber)'; e.currentTarget.style.background = 'var(--surface3)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--surface2)'; }}>
                    <div>
                      <div style={{ fontSize: '.88rem', fontWeight: 600, color: 'var(--text)', marginBottom: '.15rem' }}>{c.title}</div>
                      <div style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>{c.platform} · {c.level}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '.4rem', flexShrink: 0 }}>
                      {c.is_free && <Tag color="green">FREE</Tag>}
                      <Tag color="amber">⭐ {c.rating.toFixed(1)}</Tag>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <QuizModal isOpen={!!quiz} pathId={result?.path_id} milestoneOrder={quiz?.order} milestoneTitle={quiz?.title} onClose={() => setQuiz(null)} onPass={handleQuizPass} />
    </div>
  );
}

function Tag({ color, children }) {
  const c = { green: { bg: 'var(--green-dim)', color: 'var(--green)', border: 'rgba(16,185,129,0.25)' }, amber: { bg: 'var(--amber-dim)', color: 'var(--amber)', border: 'rgba(245,158,11,0.25)' } }[color];
  return <span style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}`, borderRadius: '2rem', padding: '.15rem .55rem', fontSize: '.72rem', fontWeight: 700 }}>{children}</span>;
}

function Spin() {
  return <span style={{ width: '1rem', height: '1rem', border: '2px solid rgba(0,0,0,0.2)', borderTopColor: '#000', borderRadius: '50%', animation: 'spin .65s linear infinite', display: 'inline-block' }} />;
}
