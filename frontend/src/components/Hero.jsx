import React from 'react';

const Hero = ({ onGenerate }) => (
  <div style={{
    minHeight: '100vh',
    background: 'linear-gradient(135deg, var(--bg), var(--surface-hover))',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4rem 2rem',
    textAlign: 'center',
    position: 'relative',
    overflow: 'hidden'
  }}>
    {/* Decorative blobs */}
    <div style={{
      position: 'absolute',
      top: '-20%',
      right: '-20%',
      width: '50%',
      height: '50%',
      background: 'radial-gradient(circle at 30% 20%, rgba(59,130,246,0.15), transparent 50%)',
      borderRadius: '50%',
      animation: 'float 6s ease-in-out infinite'
    }} />
    <div style={{
      position: 'absolute',
      bottom: '-10%',
      left: '-10%',
      width: '40%',
      height: '40%',
      background: 'radial-gradient(circle at 80% 80%, rgba(16,185,129,0.1), transparent 50%)',
      borderRadius: '50%',
      animation: 'float 8s ease-in-out infinite reverse'
    }} />
    
    <div style={{
      maxWidth: '800px',
      margin: '0 auto',
      position: 'relative',
      zIndex: 2
    }}>
      <h1 style={{
        fontFamily: 'Space Grotesk, sans-serif',
        fontSize: 'clamp(3.5rem, 10vw, 7rem)',
        fontWeight: 800,
        lineHeight: 1,
        marginBottom: '1rem',
        letterSpacing: '-0.025em',
        background: 'linear-gradient(135deg, var(--primary), #6366f1, var(--success))',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text'
      }}>
        Master Anything
      </h1>
      
      <p style={{
        fontSize: 'clamp(1.25rem, 3vw, 1.875rem)',
        lineHeight: 1.5,
        marginBottom: '3.5rem',
        color: 'var(--text)',
        opacity: 0.95
      }}>
        AI creates your perfect learning path. Track progress, fill skill gaps, solve doubts instantly.
      </p>
      
      <button onClick={onGenerate} style={{
        background: 'linear-gradient(135deg, white, #f8fafc)',
        color: 'var(--primary)',
        padding: '1.5rem 3.5rem',
        fontSize: '1.25rem',
        fontWeight: 700,
        borderRadius: 'var(--radius-md)',
        border: '1px solid rgba(255,255,255,0.2)',
        boxShadow: 'var(--shadow-lg), 0 8px 32px rgba(59,130,246,0.25)',
        cursor: 'pointer',
        transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
        letterSpacing: '0.025em',
        position: 'relative',
        overflow: 'hidden'
      }}>
        🚀 Generate Your Path
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
          transform: 'translateX(-100%)',
          transition: 'transform 0.6s',
          height: '100%'
        }} />
      </button>
    </div>
  </div>
);

export default Hero;
