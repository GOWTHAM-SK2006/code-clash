import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { api, API_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { isLoggedIn, login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isLoggedIn) {
      navigate('/dashboard', { replace: true });
    }
  }, [isLoggedIn, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError('Please enter your College ID and password.');
      return;
    }

    setSubmitting(true);

    if (trimmedUser === 'admin') {
      try {
        const res = await fetch(`${API_BASE}/admin/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: trimmedUser, password }),
        });
        const payload = await res.json().catch(() => ({}));
        if (res.ok) {
          if (payload?.token) {
            localStorage.setItem('cc_admin_session', payload.token);
          }
          navigate('/admin-dashboard');
          return;
        }
      } catch (err) {
        console.error('Admin login attempt failed', err);
      }
    }

    try {
      const data = await api.login(trimmedUser, password);
      login(data);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cc-aux-page">
      {/* Decorative Pastel Corner Blobs */}
      <div className="cc-aux-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 160" preserveAspectRatio="none">
          <path
            d="M0 95 C260 10, 520 145, 860 75 C1120 20, 1320 110, 1440 50 L1440 160 L0 160 Z"
            fill="url(#auxWaveBotA)"
          />
          <defs>
            <linearGradient id="auxWaveBotA" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffbc75" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#f3e8ff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#d8b4fe" stopOpacity="0.62" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <Navbar activePage="login" />

      <main className="page-content cc-aux-main">
        <div className="cc-aux-shell">
          {/* Left Branding Panel */}
          <section className="cc-aux-brand" aria-label="CodeClash overview">
            <Link to="/" className="cc-aux-brand-logo">
              <Zap size={28} fill="#FF7900" color="#FF7900" aria-hidden="true" />
              <span>
                Code<b>Clash</b>
              </span>
            </Link>

            <h1 className="cc-aux-brand-title">
              Compete, Code,
              <br />
              Learn &amp; <span className="cc-aux-underlined">Grow</span>
            </h1>

            <p className="cc-aux-brand-desc">
              A competitive coding platform to practise, battle, and participate in exciting events.
            </p>

            <div className="cc-aux-art-wrap">
              <img
                src="/images/auth-login-purple.png"
                alt="3D developer in purple hoodie celebrating coding success with a laptop and golden trophy"
                className="cc-aux-art-img"
              />
            </div>
          </section>

          {/* Right Form Card */}
          <section className="cc-aux-card" aria-label="Login form">
            <div className="cc-aux-card-logo">
              <Zap size={26} fill="#FF7900" color="#FF7900" aria-hidden="true" />
              <span>
                Code<b>Clash</b>
              </span>
            </div>

            <div className="cc-aux-card-head">
              <h2>Welcome back</h2>
              <p>Log in to your CodeClash account</p>
            </div>

            {error && (
              <div id="alert" className="cc-aux-alert is-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form id="loginForm" className="cc-aux-form" onSubmit={handleSubmit} noValidate>
              <div className="cc-aux-field">
                <label htmlFor="username">
                  <IdCard size={15} className="is-purple" aria-hidden="true" />
                  <span>College ID</span>
                </label>
                <div className="cc-aux-input-wrap">
                  <input
                    type="text"
                    id="username"
                    placeholder="Enter your College ID"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="cc-aux-field">
                <label htmlFor="password">
                  <Lock size={15} className="is-purple" aria-hidden="true" />
                  <span>Password</span>
                </label>
                <div className="cc-aux-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="cc-aux-eye-btn"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="cc-aux-submit" disabled={submitting}>
                <span>{submitting ? 'Logging in...' : 'Log In'}</span>
                {!submitting && <ArrowRight size={19} aria-hidden="true" />}
              </button>
            </form>

            <p className="cc-aux-footer">
              Don&apos;t have an account? <Link to="/register">Sign up</Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
