import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import './LoginPage.css';

export default function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    // Mock auth — in production wire to Firebase/Auth0
    await new Promise(r => setTimeout(r, 800));
    const user = { id: `u_${Date.now()}`, email, name: name || email.split('@')[0] };
    login(user);
    setLoading(false);
    navigate('/upload');
  };

  const handleGuest = () => {
    login({ id: 'guest', email: 'guest@demo.com', name: 'Guest User' });
    navigate('/upload');
  };

  return (
    <div className="page login-bg">
      <div className="login-wrap animate-fadeInUp">
        <div className="login-card card">
          <div className="text-center mb-24">
            <span style={{fontSize:'2.4rem'}}>🎯</span>
            <h2 className="mt-8 mb-4">InterviewCoach</h2>
            <p className="text-secondary" style={{fontSize:'0.9rem'}}>
              {mode === 'login' ? 'Welcome back! Sign in to continue.' : 'Create your free account.'}
            </p>
          </div>

          {/* Mode toggle */}
          <div className="login-toggle">
            <button
              className={`toggle-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => setMode('login')} id="tab-login"
            >Sign In</button>
            <button
              className={`toggle-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => setMode('signup')} id="tab-signup"
            >Sign Up</button>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="name-input" className="field-label">Name</label>
                <input id="name-input" className="input" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} />
              </div>
            )}
            <div className="field">
              <label htmlFor="email-input" className="field-label">Email</label>
              <input id="email-input" className="input" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="password-input" className="field-label">Password</label>
              <input id="password-input" className="input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            {error && <p className="field-error">{error}</p>}
            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={loading}
              id="auth-submit-btn"
            >
              {loading ? '⏳ Please wait…' : mode === 'login' ? '→ Sign In' : '→ Create Account'}
            </button>
          </form>

          <div className="divider-or"><span>or</span></div>

          <button className="btn btn-outline w-full" onClick={handleGuest} id="guest-btn">
            👤 Continue as Guest
          </button>

          <p className="text-center mt-16" style={{fontSize:'0.82rem',color:'var(--text-muted)'}}>
            By continuing, you agree to our{' '}
            <a href="#" className="text-accent">Terms</a> and{' '}
            <a href="#" className="text-accent">Privacy Policy</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
