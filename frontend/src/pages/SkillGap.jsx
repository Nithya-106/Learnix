import React, { useState } from 'react';
import { API } from '../utils/constants';
import { authHeaders } from '../utils/auth';
import GuestWall from '../components/GuestWall';

export default function SkillGap({ currentUser, onOpenModal }) {
  const [role, setRole]         = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills]     = useState([]);
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState(null);
  const [error, setError]       = useState('');

  if (!currentUser) return <GuestWall icon="🎯" title="Skill Gap Analysis" description="Login to analyze your skill gaps against any role." onLogin={() => onOpenModal('login')} onRegister={() => onOpenModal('register')} />;

  const addSkill = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && skillInput.trim()) {
      e.preventDefault();
      const s = skillInput.trim().replace(/,$/, '');
      if (s && !skills.includes(s)) setSkills(sk => [...sk, s]);
      setSkillInput('');
    }
  };

  const removeSkill = (s) => setSkills(sk => sk.filter(x => x !== s));

  const analyze = async () => {
    if (!role.trim()) { setError('Please enter a target role.'); return; }
    setError(''); setResult(null); setLoading(true);
    try {
      const r = await fetch(`${API}/skill-gap`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ target_role: role.trim(), current_skills: skills, target_level: 'intermediate' }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Analysis failed');
      setResult(d);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const importanceColor = { critical: 'var(--red)', high: 'var(--orange)', medium: 'var(--amber)', low: 'var(--cyan)' };
  const C = 2 * Math.PI * 38;

  return (
    <div style={{ maxWidth: '820px' }}>
      <div className="heading-2" style={{ marginBottom: '0.5rem' }}>🎯 Skill Gap Analysis</div>
      <p className="body-lg" style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Find what skills you're missing for your dream role</p>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ marginBottom: '1.2rem' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '.9rem', marginBottom: '.5rem', color: 'var(--text)' }}>Target Role</label>
          <input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Senior Frontend Engineer, Data Scientist, ML Engineer"
            onKeyDown={e => e.key === 'Enter' && analyze()}
            style={{ width: '100%', padding: '.72rem 1rem', background: 'var(--surface2)', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius-sm)', color: 'var(--text)', fontFamily: 'DM Sans,sans-serif', fontSize: '.92rem', outline: 'none' }} />
        </div>

        <div style={{ marginBottom: '1.2rem' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '.9rem', marginBottom: '.5rem', color: 'var(--text)' }}>Your Current Skills</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.4rem', padding: '.6rem .75rem', background: 'var(--surface2)', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius-sm)', minHeight: '2.8rem', cursor: 'text' }} onClick={() => document.getElementById('skill-input').focus()}>
            {skills.map(s => (
              <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', background: 'var(--cyan-dim)', border: '1px solid rgba(6,182,212,0.25)', borderRadius: '2rem', padding: '.2rem .65rem', fontSize: '.8rem', fontWeight: 600, color: 'var(--cyan)' }}>
                {s}
                <span onClick={() => removeSkill(s)} style={{ cursor: 'pointer', fontSize: '.75rem', color: 'rgba(6,182,212,0.5)' }}>✕</span>
              </span>
            ))}
            <input id="skill-input" value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={addSkill}
              placeholder={skills.length ? '' : 'Type a skill and press Enter…'}
              style={{ border: 'none', background: 'transparent', color: 'var(--text)', fontFamily: 'DM Sans,sans-serif', fontSize: '.88rem', outline: 'none', minWidth: '180px', flex: 1 }} />
          </div>
          <div style={{ fontSize: '.75rem', color: 'var(--text-muted)', marginTop: '.3rem' }}>Press Enter or comma to add each skill</div>
        </div>

        {error && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: 'var(--radius-sm)', padding: '.75rem 1rem', fontSize: '.87rem', color: '#fb7185', marginBottom: '1rem' }}>{error}</div>}

        <button className="btn btn-primary w-full" onClick={analyze} disabled={loading}>
          {loading ? (
            <>
              <div style={{ width: '1rem', height: '1rem', border: '2px solid rgba(255,255,255,0.2)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin .65s linear infinite' }} />
              Analyzing…
            </>
          ) : '🎯 Analyze My Skill Gap'}
        </button>
      </div>

      {/* Results */}
      {result && (
        <div style={{ animation: 'fadeUp .4s ease' }}>
          {/* Readiness ring + summary */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginBottom: '1rem', display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <svg width="90" height="90" viewBox="0 0 90 90" style={{ flexShrink: 0 }}>
              <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" />
              <circle cx="45" cy="45" r="38" fill="none" stroke={result.overall_readiness_percent >= 70 ? 'var(--green)' : result.overall_readiness_percent >= 40 ? 'var(--amber)' : 'var(--red)'} strokeWidth="7" strokeDasharray={C} strokeDashoffset={C - (result.overall_readiness_percent / 100) * C} strokeLinecap="round" transform="rotate(-90 45 45)" />
              <text x="45" y="42" textAnchor="middle" fill="#fff" fontFamily="Syne,sans-serif" fontSize="16" fontWeight="800">{result.overall_readiness_percent}%</text>
              <text x="45" y="56" textAnchor="middle" fill="#64748b" fontSize="9">ready</text>
            </svg>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: '1.05rem', color: 'var(--white)', marginBottom: '.4rem' }}>{result.target_role}</div>
              <div style={{ color: 'var(--text-dim)', fontSize: '.88rem', lineHeight: 1.65, marginBottom: '.6rem' }}>{result.summary}</div>
              <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                {(result.strengths || []).map(s => (
                  <span key={s} style={{ background: 'var(--green-dim)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '2rem', padding: '.15rem .6rem', fontSize: '.75rem', fontWeight: 600, color: 'var(--green)' }}>✓ {s}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Skill gaps */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.4rem', marginBottom: '1rem' }}>
            <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: '.95rem', color: 'var(--white)', marginBottom: '1rem' }}>🔍 Skill Gaps</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.9rem' }}>
              {(result.skill_gaps || []).map((g, i) => {
                const color = importanceColor[g.importance] || 'var(--text-muted)';
                return (
                  <div key={i} style={{ padding: '.9rem 1rem', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '.5rem', gap: '.5rem' }}>
                      <div style={{ fontWeight: 700, fontSize: '.9rem', color: 'var(--white)' }}>{g.skill}</div>
                      <span style={{ background: `rgba(0,0,0,0.2)`, border: `1px solid ${color}33`, borderRadius: '2rem', padding: '.12rem .55rem', fontSize: '.7rem', fontWeight: 700, color, flexShrink: 0, textTransform: 'uppercase' }}>{g.importance}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '.7rem', marginBottom: g.recommended_resources?.length ? '.6rem' : 0 }}>
                      <div style={{ flex: 1, height: '5px', background: 'var(--surface3)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${(g.gap_score / 5) * 100}%`, background: color, borderRadius: '3px', transition: 'width .5s ease' }} />
                      </div>
                      <span style={{ fontSize: '.75rem', color: 'var(--text-muted)', flexShrink: 0 }}>Gap: {g.gap_score}/5</span>
                    </div>
                    {(g.recommended_resources || []).length > 0 && (
                      <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap', marginTop: '.5rem' }}>
                        {g.recommended_resources.slice(0, 2).map((r, ri) => (
                          <a key={ri} href={r.url} target="_blank" rel="noopener noreferrer"
                            style={{ fontSize: '.75rem', color: 'var(--cyan)', textDecoration: 'none', background: 'var(--cyan-dim)', border: '1px solid rgba(6,182,212,0.2)', borderRadius: '4px', padding: '.15rem .5rem' }}>
                            🔗 {r.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick wins */}
          {(result.quick_wins || []).length > 0 && (
            <div style={{ background: 'var(--green-dim)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--radius)', padding: '1.1rem 1.4rem' }}>
              <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: '.9rem', color: 'var(--green)', marginBottom: '.6rem' }}>⚡ Quick Wins</div>
              <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                {result.quick_wins.map(w => <span key={w} style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '2rem', padding: '.2rem .7rem', fontSize: '.8rem', color: 'var(--green)' }}>🚀 {w}</span>)}
              </div>
              <div style={{ marginTop: '.75rem', fontSize: '.82rem', color: 'var(--text-muted)' }}>Estimated time to job-ready: <strong style={{ color: 'var(--green)' }}>{result.estimated_weeks_to_ready} weeks</strong></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Spin({ dark }) {
  return <span style={{ width: '1rem', height: '1rem', border: `2px solid ${dark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)'}`, borderTopColor: dark ? '#000' : 'white', borderRadius: '50%', animation: 'spin .65s linear infinite', display: 'inline-block' }} />;
}
