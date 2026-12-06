import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!regAllowed) return;
    setError('');

    const cleanedMobile = mobileNumber.trim().replace(/[\s()-]/g, '');
    if (!/^\+?[0-9]{10,15}$/.test(cleanedMobile)) {
      setError('Please enter a valid 10 to 15 digit mobile number');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.register(username.trim(), email.trim(), password, displayName.trim(), cleanedMobile);
      login(data);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Navbar activePage="register" />

      <main className="auth-container">
        <div className="auth-card cc-reg-card">
          <h1>Create Account</h1>
          <p className="subtitle">Join the elite league of coders</p>

          {error && (
            <div className="alert alert-error mb-6" style={{ display: 'block' }}>
              {error}
            </div>
          )}

          {!regAllowed && (
            <div className="cc-reg-closed">
              🚫 Registrations are currently closed by administration.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-group">
              <label htmlFor="regDisplayName">Display Name</label>
              <input
                id="regDisplayName"
                type="text"
                className="form-input"
                placeholder="How should we call you?"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={!regAllowed}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="regUsername">Username</label>
              <input
                id="regUsername"
                type="text"
                className="form-input"
                placeholder="Enter your Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={!regAllowed}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="regEmail">Email Address</label>
              <input
                id="regEmail"
                type="email"
                className="form-input"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!regAllowed}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="regMobile">Mobile Number</label>
              <input
                id="regMobile"
                type="tel"
                className="form-input"
                placeholder="+91 9876543210"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                disabled={!regAllowed}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="regPassword">Password</label>
              <div className="password-wrapper">
                <input
                  id="regPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={!regAllowed}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="regConfirmPassword">Confirm Password</label>
              <input
                id="regConfirmPassword"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={!regAllowed}
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              disabled={!regAllowed || submitting}
            >
              {submitting ? '⏳ Launching...' : 'Launch Account'}
            </button>
          </form>

          <p className="auth-footer">
            Already part of the clash? <Link to="/login">Log in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
