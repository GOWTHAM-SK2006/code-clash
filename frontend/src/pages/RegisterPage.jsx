import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Smartphone,
  User,
  UserCheck,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { api, API_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { isLoggedIn, login } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [regAllowed, setRegAllowed] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isLoggedIn) {
      navigate('/dashboard', { replace: true });
      return;
    }
    fetch(`${API_BASE}/auth/registration-status`)
      .then((res) => res.json())
      .then((status) => {
        if (status && status.allowed === false) {
          setRegAllowed(false);
        }
      })
      .catch(() => {});
  }, [isLoggedIn, navigate]);

  const passwordTooShort = password.length > 0 && password.length < 6;
  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const passwordsMatch = confirmPassword.length >= 6 && password === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!regAllowed) return;
    setError('');

    const trimDisplay = displayName.trim();
    const trimUser = username.trim();
    const trimEmail = email.trim();
    const cleanedMobile = mobileNumber.trim().replace(/[\s()-]/g, '');

    if (!trimDisplay || !trimUser || !trimEmail || !cleanedMobile || !password || !confirmPassword) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!/^\+?[0-9]{10,15}$/.test(cleanedMobile)) {
      setError('Please enter a valid 10 to 15 digit mobile number');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.register(trimUser, trimEmail, password, trimDisplay, cleanedMobile);
      login(data);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cc-aux-page">
      {/* Decorative Pastel Corner Waves */}
      <div className="cc-aux-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 160" preserveAspectRatio="none">
          <path
            d="M0 95 C260 10, 520 145, 860 75 C1120 20, 1320 110, 1440 50 L1440 160 L0 160 Z"
            fill="url(#auxWaveBotB)"
          />
          <defs>
            <linearGradient id="auxWaveBotB" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.62" />
              <stop offset="50%" stopColor="#fff2e6" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ffbc75" stopOpacity="0.6" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <Navbar activePage="register" />

      <main className="page-content cc-aux-main">
        <div className="cc-aux-shell is-register">
          {/* Left Branding Panel */}
          <section className="cc-aux-brand" aria-label="Join CodeClash overview">
            <Link to="/" className="cc-aux-brand-logo">
              <Zap size={28} fill="#FF7900" color="#FF7900" aria-hidden="true" />
              <span>
                Code<b>Clash</b>
              </span>
            </Link>

            <h1 className="cc-aux-brand-title">
              Join <span>CodeClash</span>
            </h1>

            <p className="cc-aux-brand-desc">
              Create your account and step into a competitive coding arena.
            </p>

            <div className="cc-aux-brand-bar" />

            <div className="cc-aux-art-wrap">
              <img
                src="/images/auth-signup-orange.png"
                alt="Excited 3D developer in orange hoodie celebrating with laptop, trophy, and coding symbols"
                className="cc-aux-art-img"
              />
            </div>
          </section>

          {/* Right Form Card */}
          <section className="cc-aux-card is-register" aria-label="Registration form">
            <div className="cc-aux-card-logo">
              <Zap size={26} fill="#FF7900" color="#FF7900" aria-hidden="true" />
              <span>
                Code<b>Clash</b>
              </span>
            </div>

            <div className="cc-aux-card-head">
              <h2>Create Account</h2>
              <p>Join the elite league of coders</p>
            </div>

            {error && (
              <div className="cc-aux-alert is-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {!regAllowed && (
              <div className="cc-aux-alert is-closed" role="status">
                <AlertCircle size={17} aria-hidden="true" />
                <span>Registrations are currently closed by administration.</span>
              </div>
            )}

            <form className="cc-aux-form is-compact" onSubmit={handleSubmit} noValidate>
              <div className="cc-aux-grid-2">
                <div className="cc-aux-field">
                  <label htmlFor="regDisplayName">
                    <User size={14} aria-hidden="true" />
                    <span>Display Name</span>
                  </label>
                  <div className="cc-aux-input-wrap">
                    <input
                      id="regDisplayName"
                      type="text"
                      placeholder="How should we call you?"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      disabled={!regAllowed}
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                <div className="cc-aux-field">
                  <label htmlFor="regUsername">
                    <UserCheck size={14} aria-hidden="true" />
                    <span>Username</span>
                  </label>
                  <div className="cc-aux-input-wrap">
                    <input
                      id="regUsername"
                      type="text"
                      placeholder="Enter your Username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={!regAllowed}
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="cc-aux-grid-2">
                <div className="cc-aux-field">
                  <label htmlFor="regEmail">
                    <Mail size={14} aria-hidden="true" />
                    <span>Email Address</span>
                  </label>
                  <div className="cc-aux-input-wrap">
                    <input
                      id="regEmail"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={!regAllowed}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div className="cc-aux-field">
                  <label htmlFor="regMobile">
                    <Smartphone size={14} aria-hidden="true" />
                    <span>Mobile Number</span>
                  </label>
                  <div className="cc-aux-input-wrap">
                    <input
                      id="regMobile"
                      type="tel"
                      placeholder="+91 9876543210"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      disabled={!regAllowed}
                      autoComplete="tel"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="cc-aux-field">
                <label htmlFor="regPassword">
                  <Lock size={14} aria-hidden="true" />
                  <span>Password</span>
                </label>
                <div className={`cc-aux-input-wrap ${passwordTooShort ? 'is-invalid' : ''}`}>
                  <input
                    id="regPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={!regAllowed}
                    autoComplete="new-password"
                    minLength={6}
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
                {passwordTooShort && (
                  <small className="cc-aux-hint is-error">Password must be at least 6 characters.</small>
                )}
              </div>

              <div className="cc-aux-field">
                <label htmlFor="regConfirmPassword">
                  <Lock size={14} aria-hidden="true" />
                  <span>Confirm Password</span>
                </label>
                <div
                  className={`cc-aux-input-wrap ${
                    passwordMismatch ? 'is-invalid' : passwordsMatch ? 'is-valid' : ''
                  }`}
                >
                  <input
                    id="regConfirmPassword"
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={!regAllowed}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    className="cc-aux-eye-btn"
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    onClick={() => setShowConfirm((v) => !v)}
                  >
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {passwordMismatch && (
                  <small className="cc-aux-hint is-error">Passwords do not match.</small>
                )}
                {passwordsMatch && (
                  <small className="cc-aux-hint is-ok">
                    <CheckCircle2 size={13} aria-hidden="true" /> Passwords match
                  </small>
                )}
              </div>

              <button
                type="submit"
                className="cc-aux-submit"
                disabled={!regAllowed || submitting}
              >
                <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
                {!submitting && <ArrowRight size={19} aria-hidden="true" />}
              </button>
            </form>

            <p className="cc-aux-footer">
              Already part of the clash? <Link to="/login">Log In</Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
