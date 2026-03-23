import React, { useState, useEffect, useRef } from 'react';

export default function AuthModal({ isOpen, defaultTab = 'login', onClose, onLogin, onRegister }) {
  const [tab, setTab] = useState(defaultTab);
  const [formData, setFormData] = useState({
    loginId: '', loginPw: '',
    regUser: '', regEmail: '', regPw: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState({ login: false, reg: false });
  const modalRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => modalRef.current?.focus(), 100);
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const clearForm = () => {
    setError(''); 
    setSuccess(''); 
    setFormData({
      loginId: '', loginPw: '',
      regUser: '', regEmail: '', regPw: ''
    });
  };

  const handleSubmit = async (type) => {
    clearForm();
    setLoading(type);
    try {
      if (type === 'login') {
        await onLogin(formData.loginId, formData.loginPw);
      } else {
        await onRegister(formData.regUser, formData.regEmail, formData.regPw);
        setSuccess('Account created successfully!');
        setTimeout(onClose, 1500);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (newTab) => {
    setTab(newTab);
    clearForm();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'Enter' && !loading) {
      tab === 'login' ? handleSubmit('login') : handleSubmit('register');
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(255,255,255,0.95)',
        backdropFilter: 'blur(24px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem'
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div 
        ref={modalRef}
        className="card glass"
        style={{
          width: '100%',
          maxWidth: '440px',
          maxHeight: '90vh',
          overflowY: 'auto'
        }}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        {/* Header */}
        <div className="p-10 pb-4 text-center">
          <h2 className="heading-1" style={{ fontFamily: 'Space Grotesk' }}>
            {tab === 'login' ? 'Welcome back' : 'Create Account'}
          </h2>
          <p className="body-lg" style={{ color: 'var(--text-muted)' }}>
            {tab === 'login' ? 'Enter your credentials' : 'Join LearnPath today'}
          </p>
        </div>

        {/* Tabs */}
        <div style={{
          padding: '0 2.5rem',
          marginBottom: '2rem'
        }}>
        <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '2rem' }}>
          <button className={`btn ${tab === 'login' ? 'btn-primary' : 'btn-secondary'} py-3`} onClick={() => switchTab('login')}>
            Login
          </button>
          <button className={`btn ${tab === 'register' ? 'btn-primary' : 'btn-secondary'} py-3`} onClick={() => switchTab('register')}>
            Sign Up
          </button>
        </div>
        </div>

        {/* Form */}
        <div style={{ padding: '0 2.5rem 2.5rem' }}>
          {tab === 'login' ? (
            <LoginForm 
              formData={formData} 
              setFormData={setFormData}
              error={error}
              loading={loading === 'login'}
              onSubmit={() => handleSubmit('login')}
            />
          ) : (
            <RegisterForm 
              formData={formData} 
              setFormData={setFormData}
              error={error}
              loading={loading === 'register'}
              onSubmit={() => handleSubmit('register')}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Login Form Component
const LoginForm = ({ formData, setFormData, error, loading, onSubmit }) => (
  <div>
    <div className="form-group">
      <label className="form-label">Email or Username</label>
      <input 
        type="text" 
        value={formData.loginId}
        onChange={(e) => setFormData({...formData, loginId: e.target.value})}
        placeholder="john@example.com"
        className="form-input focus-visible:ring-2 ring-info"
        disabled={loading}
      />
    </div>
    <div className="form-group">
      <label className="form-label">Password</label>
      <div className="relative">
        <input 
          type="password" 
          value={formData.loginPw}
          onChange={(e) => setFormData({...formData, loginPw: e.target.value})}
          placeholder="••••••••"
          className="form-input pr-12 focus-visible:ring-2 ring-info"
          disabled={loading}
        />
        <button 
          type="button"
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-muted hover:text-text-primary transition-colors"
          onClick={() => console.log('toggle')}
        >
          👁
        </button>
      </div>
    </div>
    {error && <div className="card p-4 mb-6 bg-danger/10 border-danger text-danger text-sm rounded-radius">{error}</div>}
    
    <button 
      onClick={onSubmit}
      disabled={loading}
      className="btn w-full btn-primary text-lg py-4 mb-6 shadow-lg hover:shadow-xl transform hover:-translate-y-px transition-all disabled:opacity-50"
    >
      {loading ? (
        <>
          <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          Signing in...
        </>
      ) : 'Sign In'}
    </button>
    
    <p className="text-center text-sm text-text-muted">
      Don't have an account?{' '}
      <button className="font-medium text-primary hover:text-info transition-colors">
        Create one
      </button>
    </p>
  </div>
);

// Register Form Component
const RegisterForm = ({ formData, setFormData, error, loading, onSubmit }) => (
  <div>
    <div className="form-group">
      <label className="form-label">Username</label>
      <input 
        type="text" 
        value={formData.regUser}
        onChange={(e) => setFormData({...formData, regUser: e.target.value})}
        placeholder="yourusername"
        className="form-input focus-visible:ring-2 ring-info"
        disabled={loading}
      />
    </div>
    <div className="form-group">
      <label className="form-label">Email</label>
      <input 
        type="email" 
        value={formData.regEmail}
        onChange={(e) => setFormData({...formData, regEmail: e.target.value})}
        placeholder="your@email.com"
        className="form-input focus-visible:ring-2 ring-info"
        disabled={loading}
      />
    </div>
    <div className="form-group">
      <label className="form-label">Password</label>
      <div className="relative">
        <input 
          type="password" 
          value={formData.regPw}
          onChange={(e) => setFormData({...formData, regPw: e.target.value})}
          placeholder="••••••••"
          className="form-input pr-12 focus-visible:ring-2 ring-info"
          disabled={loading}
        />
        <button 
          type="button"
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-muted hover:text-text-primary"
          onClick={() => console.log('toggle')}
        >
          👁
        </button>
      </div>
    </div>
    {error && <div className="card p-4 mb-6 bg-danger/10 border-danger text-danger text-sm rounded-radius">{error}</div>}
    
    <button 
      onClick={onSubmit}
      disabled={loading}
      className="btn w-full btn-primary text-lg py-4 mb-6 shadow-lg hover:shadow-xl transform hover:-translate-y-px transition-all disabled:opacity-50"
    >
      {loading ? (
        <>
          <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          Creating account...
        </>
      ) : 'Create Account'}
    </button>
    
    <p className="text-center text-sm text-text-muted">
      Already have an account?{' '}
      <button className="font-medium text-primary hover:text-info transition-colors">
        Sign in
      </button>
    </p>
  </div>
);

