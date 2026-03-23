import React, { useState, useEffect } from 'react';
import { API } from '../utils/constants';
import { authHeaders } from '../utils/auth';

export default function QuizModal({ isOpen, pathId, milestoneOrder, milestoneTitle, onClose, onPass }) {
  const [state, setState]       = useState('loading');
  const [questions, setQs]      = useState([]);
  const [current, setCurrent]   = useState(0);
  const [answers, setAnswers]   = useState([]);
  const [answered, setAnswered] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!isOpen || !pathId) return;
    setState('loading'); setQs([]); setCurrent(0); setAnswers([]); setAnswered(false); setSelected(null);
    fetch(`${API}/paths/${pathId}/quiz/${milestoneOrder}`, { headers: authHeaders() })
      .then(r => r.json().then(d => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) throw new Error(d.error || 'Quiz failed');
        setQs(d.questions || []);
        setAnswers(new Array((d.questions || []).length).fill(null));
        setState('quiz');
      })
      .catch(() => { onClose(); onPass(); });
  }, [isOpen, pathId, milestoneOrder]);

  if (!isOpen) return null;

  const q = questions[current];
  const correct = answers.filter(a => a === true).length;
  const pct = questions.length ? Math.round(correct / questions.length * 100) : 0;
  const passed = pct >= 60;
  const C = 2 * Math.PI * 45;

  const pick = (i) => {
    if (answered) return;
    const ok = i === q.correct_index;
    const a = [...answers]; a[current] = ok;
    setAnswers(a); setAnswered(true); setSelected(i);
  };

  const next = () => {
    if (current < questions.length - 1) { setCurrent(c => c + 1); setAnswered(false); setSelected(null); }
    else setState('results');
  };

  const retry = () => {
    setCurrent(0); setAnswers(new Array(questions.length).fill(null)); setAnswered(false); setSelected(null); setState('quiz');
  };

  const OPT = ['A','B','C','D'];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.82)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '1rem' }}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius)', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 30px 90px rgba(0,0,0,.65)', animation: 'fadeUp .25s ease' }}>

        {state === 'loading' && (
          <div style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
            <div style={{ width: '2.5rem', height: '2.5rem', border: '3px solid var(--surface3)', borderTopColor: 'var(--violet)', borderRadius: '50%', animation: 'spin .7s linear infinite', margin: '0 auto 1rem' }} />
            <div style={{ fontSize: '.9rem', color: 'var(--text-muted)' }}>Generating quiz questions…</div>
          </div>
        )}

        {state === 'quiz' && q && (
          <>
            <div style={{ padding: '1.4rem 1.5rem 1rem', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: 'var(--surface)', zIndex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '.6rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', background: 'var(--violet-dim)', border: '1px solid rgba(139,92,246,0.25)', borderRadius: '2rem', padding: '.22rem .7rem', fontSize: '.72rem', fontWeight: 700, color: 'var(--violet)' }}>📝 Milestone Quiz</span>
                <button onClick={() => { onClose(); onPass(); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '.8rem', fontWeight: 600, fontFamily: 'DM Sans,sans-serif' }}>Skip →</button>
              </div>
              <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: '1rem', color: 'var(--white)', marginBottom: '.2rem' }}>{milestoneTitle}</div>
              <div style={{ fontSize: '.8rem', color: 'var(--text-muted)', marginBottom: '.75rem' }}>Answer 5 questions to confirm your understanding</div>
              <div style={{ display: 'flex', gap: '.4rem' }}>
                {questions.map((_, i) => (
                  <div key={i} style={{ width: '.55rem', height: '.55rem', borderRadius: '50%', transition: 'all .3s', background: i === current ? 'var(--violet)' : answers[i] === true ? 'var(--green)' : answers[i] === false ? 'var(--red)' : 'var(--surface3)', border: `1px solid ${i === current ? 'var(--violet)' : answers[i] === true ? 'var(--green)' : answers[i] === false ? 'var(--red)' : 'var(--border-bright)'}` }} />
                ))}
              </div>
            </div>

            <div style={{ padding: '1.4rem 1.5rem' }}>
              <div style={{ fontSize: '.73rem', fontWeight: 700, color: 'var(--violet)', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: '.5rem' }}>Question {current + 1} of {questions.length}</div>
              <div style={{ fontFamily: 'Syne,sans-serif', fontSize: '1rem', fontWeight: 700, color: 'var(--white)', lineHeight: 1.5, marginBottom: '1.1rem' }}>{q.question}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.55rem' }}>
                {q.options.map((opt, i) => {
                  let bg = 'var(--surface2)', border = 'var(--border-bright)', lc = 'var(--text-muted)';
                  if (answered) {
                    if (i === q.correct_index) { bg = 'var(--green-dim)'; border = 'var(--green)'; lc = 'var(--green)'; }
                    else if (i === selected)    { bg = 'var(--red-dim)';   border = 'var(--red)';   lc = 'var(--red)';   }
                  } else if (i === selected) { bg = 'var(--violet-dim)'; border = 'var(--violet)'; lc = 'var(--violet)'; }
                  return (
                    <div key={i} onClick={() => pick(i)} style={{ display: 'flex', alignItems: 'center', gap: '.8rem', padding: '.75rem 1rem', background: bg, border: `1.5px solid ${border}`, borderRadius: 'var(--radius-sm)', cursor: answered ? 'default' : 'pointer', transition: 'all .18s', userSelect: 'none' }}>
                      <div style={{ width: '1.7rem', height: '1.7rem', borderRadius: '50%', background: bg, border: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '.75rem', fontWeight: 700, color: lc, flexShrink: 0 }}>{OPT[i]}</div>
                      <div style={{ fontSize: '.9rem', color: 'var(--text)', lineHeight: 1.45 }}>{opt}</div>
                    </div>
                  );
                })}
              </div>
              {answered && (
                <div style={{ marginTop: '.9rem', padding: '.75rem 1rem', background: 'var(--surface3)', borderLeft: `3px solid ${answers[current] ? 'var(--green)' : 'var(--red)'}`, borderRadius: '0 var(--radius-sm) var(--radius-sm) 0', fontSize: '.84rem', color: 'var(--text-dim)', lineHeight: 1.6 }}>
                  {answers[current] ? '✅ ' : '❌ '}{q.explanation}
                </div>
              )}
            </div>

            <div style={{ padding: '1rem 1.5rem 1.4rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: '.82rem', color: 'var(--text-muted)' }}>{current > 0 ? `${answers.filter(a => a === true).length} correct so far` : ''}</div>
              {answered && (
                <button onClick={next} style={{ background: 'linear-gradient(135deg, var(--amber), var(--violet))', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', padding: '.65rem 1.4rem', fontSize: '.9rem', fontWeight: 700, fontFamily: 'DM Sans,sans-serif', cursor: 'pointer', boxShadow: '0 4px 12px rgba(245,158,11,0.4)' }}>
                  {current === questions.length - 1 ? 'See Results →' : 'Next →'}
                </button>
              )}
            </div>
          </>
        )}

        {state === 'results' && (
          <div style={{ textAlign: 'center', padding: '1.75rem 1.5rem 2rem' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '.85rem' }}>{pct === 100 ? '🏆' : passed ? '🎉' : '📚'}</div>
            <svg width="110" height="110" viewBox="0 0 110 110" style={{ margin: '0 auto 1.25rem', display: 'block' }}>
              <circle cx="55" cy="55" r="45" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" />
              <circle cx="55" cy="55" r="45" fill="none" stroke={passed ? '#10b981' : pct >= 40 ? '#f59e0b' : '#f43f5e'} strokeWidth="8" strokeDasharray={C} strokeDashoffset={C - (pct / 100) * C} strokeLinecap="round" transform="rotate(-90 55 55)" style={{ transition: 'stroke-dashoffset 1s ease' }} />
              <text x="55" y="52" textAnchor="middle" fill="#fff" fontFamily="Syne,sans-serif" fontSize="20" fontWeight="800">{pct}%</text>
              <text x="55" y="67" textAnchor="middle" fill="#64748b" fontSize="10">{correct}/{questions.length}</text>
            </svg>
            <div style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.3rem', fontWeight: 800, color: 'var(--white)', marginBottom: '.4rem' }}>{pct === 100 ? 'Perfect!' : passed ? 'Quiz Passed!' : 'Not quite yet'}</div>
            <div style={{ fontSize: '.88rem', color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>{passed ? `${correct}/${questions.length} correct — solid understanding!` : `${correct}/${questions.length} correct. Need 3+ to pass. Review and retry!`}</div>
            <div style={{ display: 'flex', gap: '.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              {passed ? (
                <>
                  <button onClick={() => { onClose(); onPass(); }} style={{ padding: '.7rem 1.4rem', borderRadius: 'var(--radius-sm)', background: 'var(--green)', color: '#000', border: 'none', fontSize: '.9rem', fontWeight: 700, cursor: 'pointer' }}>✅ Mark Complete</button>
                  <button onClick={onClose} style={{ padding: '.7rem 1.4rem', borderRadius: 'var(--radius-sm)', background: 'var(--surface3)', color: 'var(--text-muted)', border: '1px solid var(--border)', fontSize: '.82rem', cursor: 'pointer' }}>Close</button>
                </>
              ) : (
                <>
                  <button onClick={retry} style={{ padding: '.7rem 1.4rem', borderRadius: 'var(--radius-sm)', background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border-bright)', fontSize: '.9rem', fontWeight: 700, cursor: 'pointer' }}>🔄 Retry</button>
                  <button onClick={() => { onClose(); onPass(); }} style={{ padding: '.7rem 1.4rem', borderRadius: 'var(--radius-sm)', background: 'var(--surface3)', color: 'var(--text-muted)', border: '1px solid var(--border)', fontSize: '.82rem', cursor: 'pointer' }}>Mark complete anyway</button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

