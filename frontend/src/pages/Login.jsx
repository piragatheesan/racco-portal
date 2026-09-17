import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/racco-logo.png';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ username, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-left">
        <img src={logo} alt="RACCO" style={{ width: 260, marginBottom: 24, mixBlendMode: 'screen' }} />
        <h1 style={{ fontSize: 'clamp(28px,4vw,48px)', fontWeight: 800, lineHeight: 1.1, marginBottom: 12 }}>
          Attendance<br />Management Portal
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: 14.5, maxWidth: 420, lineHeight: 1.65, marginBottom: 20 }}>
          Track members, meetings and projects — built for the officers who navigate the Rotaract Club of Colombo Odyssey forward.
        </p>
        <div style={{ color: 'var(--gold2)', fontWeight: 700, letterSpacing: '.06em', fontSize: 13.5 }}>
          ✦ LEAD · LEARN · SERVE ✦
        </div>
      </div>

      <div className="login-right">
        <form className="login-card fade-in" onSubmit={handleSubmit}>
          <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Sign in</div>
          <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 22 }}>Enter your portal credentials to continue.</div>

          {error && (
            <div style={{ background: 'rgba(200,16,46,.12)', border: '1px solid rgba(200,16,46,.35)', color: '#fca5a5', borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 14 }}>
              {error}
            </div>
          )}

          <label className="form-label-racco">Username</label>
          <input className="form-control-racco" placeholder="e.g. president" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required />

          <label className="form-label-racco">Password</label>
          <input type="password" className="form-control-racco" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required style={{ marginBottom: 20 }} />

          <button type="submit" className="btn-racalbs w-100 justify-content-center" style={{ padding: 11 }} disabled={loading}>
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />Signing in...</> : 'Sign In'}
          </button>

          <div className="odyssey-divider" style={{ marginTop: 18 }}><span>Rotaract District 3220</span></div>
          <a
            href="https://rmis.rotaract3220.org/login?callbackUrl=%2Fcalendar"
            target="_blank" rel="noreferrer"
            className="btn-gold w-100 justify-content-center"
          >
            <i className="bi bi-compass-fill" />Open RMIS Portal
          </a>
        </form>
      </div>
    </div>
  );
}
