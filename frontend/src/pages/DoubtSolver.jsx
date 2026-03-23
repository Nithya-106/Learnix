import React, { useState, useRef, useEffect } from 'react';
import { API } from '../utils/constants';
import { authHeaders } from '../utils/auth';
import GuestWall from '../components/GuestWall';
import { simpleMarkdown } from '../utils/markdown';

export default function DoubtSolver({ currentUser, onOpenModal }) {
  const [messages, setMessages]   = useState([]);
  const [input, setInput]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [followUps, setFollowUps] = useState([]);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  if (!currentUser) return <GuestWall icon="💬" title="AI Doubt Solver" description="Login to get instant answers to any learning question." onLogin={() => onOpenModal('login')} onRegister={() => onOpenModal('register')} />;

  const send = async (q) => {
    const question = (q || input).trim();
    if (!question || loading) return;
    setInput(''); setFollowUps([]);
    const history = messages.map(m => ({ role: m.role, content: m.content }));
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setLoading(true);
    try {
      const r = await fetch(`${API}/doubt-solver`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ question, conversation_history: history }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Request failed');
      setMessages(prev => [...prev, { role: 'assistant', content: d.answer, key_concepts: d.key_concepts }]);
      setFollowUps(d.follow_up_questions || []);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: `❌ Error: ${e.message}` }]);
    }
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 60px)' }}>
      <div className="heading-2" style={{ textAlign: 'center', marginBottom: '1rem' }}>💬 AI Doubt Solver</div>
      <p className="body-lg" style={{ color: 'var(--text-muted)', textAlign: 'center', marginBottom: '2rem' }}>Ask anything about your learning. Get expert answers instantly.</p>

      {/* Chat window */}
      <div className="card" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {messages.length === 0 && (
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem', color: 'var(--accent3)' }}>💬</div>
            <div className="heading-2" style={{ marginBottom: '0.5rem' }}>Ask me anything</div>
            <p className="body-lg" style={{ color: 'var(--text-muted)' }}>Explain concepts, debug errors, compare approaches, or request examples.</p>
            <div className="grid-responsive">
              {['Explain async/await in JS', 'What is overfitting?', 'How does CORS work?'].map(s => (
                <button key={s} onClick={() => send(s)} className="btn btn-primary stat-card">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem',
            marginBottom: '1rem'
          }}>
            <div className="stat-card" style={{ 
              width: '2.5rem', 
              height: '2.5rem', 
              flexShrink: 0, 
              fontSize: '1.1rem',
              background: m.role === 'user' ? 'var(--gradient-fire)' : 'var(--gradient-vibrant)'
            }}>
              {m.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className="card" style={{ flex: 1 }}>
              <div style={{ padding: '1rem 1.25rem', lineHeight: 1.7, color: 'var(--text-primary)' }}>
                {m.role === 'assistant'
                  ? <div dangerouslySetInnerHTML={{ __html: simpleMarkdown(m.content) }} />
                  : m.content}
              </div>
              {m.role === 'assistant' && m.key_concepts?.length > 0 && (
                <div className="grid-responsive" style={{ padding: '0.75rem 1rem', gap: '0.5rem', background: 'var(--surface-hover)' }}>
                  {m.key_concepts.map(c => (
                    <span className="stat-card" style={{ fontSize: '0.8rem', background: 'var(--gradient-ocean)' }}>
                      🔑 {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1rem'
          }}>
            <div className="stat-card" style={{ width: '2.5rem', height: '2.5rem', fontSize: '1.1rem', background: 'var(--gradient-vibrant)' }}>🤖</div>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent3)', animation: 'bounceSubtle 1s infinite' }} />
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent2)', animation: 'bounceSubtle 1s infinite 0.2s' }} />
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent1)', animation: 'bounceSubtle 1s infinite 0.4s' }} />
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>AI is typing...</span>
            </div>
          </div>
        )}

        {followUps.length > 0 && !loading && (
          <div className="card">
            <div className="heading-2" style={{ fontSize: '0.875rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>FOLLOW-UP SUGGESTIONS</div>
            <div className="grid-responsive" style={{ gap: '0.75rem' }}>
              {followUps.map(q => (
                <button key={q} onClick={() => send(q)} className="btn btn-primary stat-card">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="card" style={{ marginTop: '1rem', display: 'flex', alignItems: 'flex-end', gap: '1rem', padding: '1rem' }}>
        <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          className="form-input" style={{ minHeight: '44px' }}
          placeholder="Ask a question… (Enter to send, Shift+Enter for new line)"
          rows={1} />
        <button className="btn btn-primary" onClick={() => send()} disabled={loading || !input.trim()}>
          ➤
        </button>
      </div>
    </div>
  );
}

