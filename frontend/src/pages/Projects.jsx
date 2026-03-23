import React, { useState } from 'react';
import { API, LEVEL_LABELS } from '../utils/constants';
import { authHeaders } from '../utils/auth';
import GuestWall from '../components/GuestWall';

const LEVELS = Object.keys(LEVEL_LABELS);
const TYPES  = ['all','mini','medium','large'];
const DIFF_COLOR = { beginner: 'var(--green)', intermediate: 'var(--amber)', advanced: 'var(--red)' };
const TYPE_COLOR  = { mini: 'var(--cyan)', medium: 'var(--violet)', large: 'var(--orange)' };

export default function Projects({ currentUser, onOpenModal }) {
  const [skill, setSkill]       = useState('');
  const [level, setLevel]       = useState('intermediate');
  const [type, setType]         = useState('all');
  const [interests, setInterests] = useState('');
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState(null);
  const [error, setError]       = useState('');
  const [expanded, setExpanded] = useState(null);

  if (!currentUser) return <GuestWall icon="🛠" title="Project Recommendations" description="Login to get AI-generated project ideas tailored to your skills." onLogin={() => onOpenModal('login')} onRegister={() => onOpenModal('register')} />;

  const fetch_ = async () => {
    if (!skill.trim()) { setError('Please enter a skill or goal.'); return; }
    setError(''); setResult(null); setLoading(true);
    try {
      const r = await fetch(`${API}/projects`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ skill_goal: skill, current_level: level, interests, project_type: type, completed_skills: [] }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Failed');
      setResult(d); setExpanded(0);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: '820px' }}>
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)' }}>🛠 Project Recommendations</div>
        <div style={{ color: 'var(--text-muted)', marginTop: '.1rem', fontSize: '.82rem' }}>Get portfolio-worthy project ideas matched to your skill level</div>
      </div>

      {/* Form - Main card with Generate page glow */}
      <div style={{
        background: 'var(--surface)',
        borderRadius: '16px',
        padding: '1.75rem',
        border: '1.5px solid transparent',
        backgroundClip: 'padding-box',
        boxShadow: '0 0 0 1.5px rgba(99,102,241,0.5), 0 0 0 3px rgba(168,85,247,0.2), 0 8px 32px rgba(99,102,241,0.1)',
        transition: 'box-shadow 0.3s ease',
        marginBottom: '1.5rem'
      }}>
        <div style={{ marginBottom: '1.2rem' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '.9rem', marginBottom: '.5rem', color: '#6366f1' }}>Skill / Learning Goal</label>
          <input 
            value={skill} 
            onChange={e => setSkill(e.target.value)} 
            onKeyDown={e => e.key === 'Enter' && fetch_()} 
            placeholder="e.g. React, Python, Machine Learning, Node.js…"
            style={{ width: '100%', padding: '.72rem 1rem', background: 'var(--surface2)', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius-sm)', color: 'var(--text)', fontFamily: 'DM Sans,sans-serif', fontSize: '.92rem', outline: 'none' }}
            onFocus={e => e.currentTarget.style.boxShadow = '0 0 0 2px rgba(99,102,241,0.3)'}
            onBlur={e => e.currentTarget.style.boxShadow = 'none'}
          />
        </div>

        <div style={{ marginBottom: '1.2rem' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '.9rem', marginBottom: '.5rem', color: '#a855f7' }}>Your Level</label>
          <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap' }}>
            {LEVELS.map(l => (
              <div key={l} onClick={() => setLevel(l)}
                style={{ 
                  padding: '.45rem 1rem',
                  borderRadius: '999px',
                  border: `1px solid ${level === l ? '#f59e0b' : 'var(--border-bright)'}`,
                  background: level === l ? 'rgba(245,158,11,0.1)' : 'transparent',
                  color: level === l ? '#f59e0b' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '.85rem',
                  fontWeight: 600,
                  transition: 'all 0.2s ease',
                  userSelect: 'none'
                }}>
                {LEVEL_LABELS[l]}
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '1.2rem' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '.9rem', marginBottom: '.5rem', color: '#ec4899' }}>Project Size</label>
          <div style={{ display: 'flex', gap: '.4rem' }}>
            {TYPES.map(t => (
              <div key={t} onClick={() => setType(t)}
                style={{ 
                  padding: '.4rem .9rem',
                  borderRadius: '999px',
                  border: `1px solid ${type === t ? '#6366f1' : 'var(--border-bright)'}`,
                  background: type === t ? 'rgba(99,102,241,0.1)' : 'transparent',
                  color: type === t ? '#6366f1' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '.83rem',
                  fontWeight: 600,
                  transition: 'all 0.2s ease',
                  userSelect: 'none', 
                  textTransform: 'capitalize'
                }}>
                {t}
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '1.4rem' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '.9rem', marginBottom: '.5rem', color: '#f59e0b' }}>Interests / Domain (optional)</label>
          <input 
            value={interests} 
            onChange={e => setInterests(e.target.value)} 
            placeholder="e.g. healthcare, gaming, finance, social media…"
            style={{ width: '100%', padding: '.72rem 1rem', background: 'var(--surface2)', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius-sm)', color: 'var(--text)', fontFamily: 'DM Sans,sans-serif', fontSize: '.92rem', outline: 'none' }}
            onFocus={e => e.currentTarget.style.boxShadow = '0 0 0 2px rgba(99,102,241,0.3)'}
            onBlur={e => e.currentTarget.style.boxShadow = 'none'}
          />
        </div>

        {error && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: 'var(--radius-sm)', padding: '.75rem 1rem', fontSize: '.87rem', color: '#fb7185', marginBottom: '1rem' }}>{error}</div>}

        <button onClick={fetch_} disabled={loading}
          style={{
            background: 'linear-gradient(135deg, #6366f1, #a855f7, #ec4899)',
            color: '#fff',
            fontWeight: 700,
            padding: '.75rem 1.5rem',
            borderRadius: '999px',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '.95rem',
            display: 'flex',
            alignItems: 'center',
            gap: '.5rem',
            transition: 'opacity 0.2s ease',
            boxShadow: '0 4px 16px rgba(168,85,247,0.3)',
            width: '100%'
          }}
          onMouseEnter={e => !loading && (e.currentTarget.style.opacity = '0.85')}
          onMouseLeave={e => !loading && (e.currentTarget.style.opacity = '1')}
        >
          {loading ? <><div style={{ width: '1rem', height: '1rem', border: '2px solid rgba(255,255,255,0.2)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.65s linear infinite' }} />Finding projects…</> : '🛠 Get Project Ideas'}
        </button>
      </div>

      {/* Results */}
      {result && (
        <div style={{ animation: 'fadeUp .4s ease' }}>
          {result.learning_tip && (
            <div style={{ background: 'var(--amber-dim)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 'var(--radius)', padding: '.85rem 1.2rem', marginBottom: '1.1rem', fontSize: '.87rem', color: 'var(--amber)', lineHeight: 1.6 }}>
              💡 {result.learning_tip}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
            {(result.projects || []).map((p, i) => (
              <div key={i} style={{ background: 'var(--surface)', border: `1px solid ${expanded === i ? 'var(--amber)' : 'var(--border)'}`, borderRadius: 'var(--radius)', overflow: 'hidden', transition: 'border-color .2s' }}>
                <div onClick={() => setExpanded(expanded === i ? null : i)} style={{ padding: '1.1rem 1.25rem', cursor: 'pointer', display: 'flex', gap: '.9rem', alignItems: 'flex-start' }}>
                  <div style={{ fontSize: '1.3rem', flexShrink: 0 }}>{'⚡🎯🛠🚀📐🎨'.split('').filter((_, j) => j % 2 === 0)[i % 3]}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '.3rem' }}>{p.title}</div>
                    <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap' }}>
                      <Tag color={DIFF_COLOR[p.difficulty]}>{p.difficulty}</Tag>
                      <Tag color={TYPE_COLOR[p.type] || 'var(--text-muted)'}>{p.type}</Tag>
                      <Tag color="var(--text-muted)">⏱ ~{p.estimated_hours}h</Tag>
                    </div>
                  </div>
                  <span style={{ color: 'var(--text-muted)', transition: 'transform .2s', display: 'inline-block', transform: expanded === i ? 'rotate(90deg)' : 'none', flexShrink: 0 }}>›</span>
                </div>

                {expanded === i && (
                  <div style={{ borderTop: '1px solid var(--border)', padding: '1.1rem 1.25rem', animation: 'fadeIn .2s ease' }}>
                    <div style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '.9rem', fontSize: '.9rem' }}>{p.description}</div>
                    <div style={{ background: 'var(--amber-dim)', border: '1px solid rgba(245,158,11,0.15)', borderRadius: 'var(--radius-sm)', padding: '.7rem .9rem', marginBottom: '.9rem', fontSize: '.84rem', color: 'var(--amber)', lineHeight: 1.6 }}>
                      🌟 {p.why_this_project}
                    </div>
                    {(p.tech_stack || []).length > 0 && (
                      <div style={{ marginBottom: '.9rem' }}>
                        <div style={{ fontSize: '.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '.4rem' }}>Tech Stack</div>
                        <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap' }}>
                          {p.tech_stack.map(t => <TechTag key={t}>{t}</TechTag>)}
                        </div>
                      </div>
                    )}
                    {(p.steps || []).length > 0 && (
                      <div style={{ marginBottom: '.9rem' }}>
                        <div style={{ fontSize: '.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '.5rem' }}>Steps</div>
                        <ol style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '.3rem' }}>
                          {p.steps.map((s, si) => <li key={si} style={{ color: 'var(--text-secondary)', fontSize: '.87rem', lineHeight: 1.6 }}>{s}</li>)}
                        </ol>
                      </div>
                    )}
                    {(p.stretch_goals || []).length > 0 && (
                      <div>
                        <div style={{ fontSize: '.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '.4rem' }}>Stretch Goals</div>
                        <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '.3rem' }}>
                          {p.stretch_goals.map((g, gi) => <li key={gi} style={{ color: 'var(--text-secondary)', fontSize: '.85rem' }}>{g}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Tag({ color, children }) {
  return <span style={{ background: `${color}18`, border: `1px solid ${color}33`, borderRadius: '2rem', padding: '.15rem .6rem', fontSize: '.73rem', fontWeight: 700, color, textTransform: 'capitalize' }}>{children}</span>;
}

function TechTag({ children }) {
  return <span style={{ background: 'var(--surface2)', border: '1px solid var(--border-bright)', borderRadius: '4px', padding: '.18rem .55rem', fontSize: '.77rem', fontFamily: 'JetBrains Mono, monospace', color: 'var(--cyan)' }}>{children}</span>;
}

function Spin({ dark }) {
  return <span style={{ width: '1rem', height: '1rem', border: `2px solid ${dark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)'}`, borderTopColor: dark ? '#000' : 'white', borderRadius: '50%', animation: 'spin .65s linear infinite', display: 'inline-block' }} />;
}

