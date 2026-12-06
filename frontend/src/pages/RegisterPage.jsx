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
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          overflow: 'hidden',
          background: '#05060A',
        }}
      >
        <div
          className="energy-bloom"
          style={{
            width: '600px',
            height: '600px',
            top: '-10%',
            left: '-10%',
            background: 'radial-gradient(circle, rgba(255, 107, 0, 0.15) 0%, transparent 70%)',
          }}
        />
        <div
          className="energy-bloom"
          style={{
            width: '500px',
            height: '500px',
            bottom: '-5%',
            right: '-5%',
            background: 'radial-gradient(circle, rgba(102, 157, 255, 0.1) 0%, transparent 70%)',
            animationDelay: '-5s',
          }}
        />
      </div>

      <Navbar activePage="register" />

      <main className="flex items-center justify-center min-h-screen pt-20 px-4">
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '24px',
            padding: '2.5rem',
            width: '100%',
            maxWidth: '440px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          }}
        >
          <div className="text-center mb-8">
            <h1
              style={{
                fontSize: '2.2rem',
                fontWeight: 900,
                letterSpacing: '-1px',
                marginBottom: '0.5rem',
                background: 'linear-gradient(to bottom, #fff, #A0A0A0)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Create Account
            </h1>
            <p className="text-gray-400 font-medium">Join the elite league of coders</p>
          </div>

          {error && (
            <div className="alert alert-error mb-6" style={{ display: 'block' }}>
              {error}
            </div>
          )}

          {!regAllowed && (
            <div
              style={{
                background: 'rgba(255,60,60,0.1)',
                border: '1px solid rgba(255,60,60,0.2)',
                color: '#ff6b6b',
                padding: '1rem',
                borderRadius: '12px',
                textAlign: 'center',
                fontWeight: 600,
                marginBottom: '2rem',
                fontSize: '0.9rem',
              }}
            >
              🚫 Registrations are currently closed by administration.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-group">
              <label className="block text-sm font-semibold text-gray-400 mb-2">Display Name</label>
              <input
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
              <label className="block text-sm font-semibold text-gray-400 mb-2">Username</label>
              <input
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
              <label className="block text-sm font-semibold text-gray-400 mb-2">Email Address</label>
              <input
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
              <label className="block text-sm font-semibold text-gray-400 mb-2">Mobile Number</label>
              <input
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
              <label className="block text-sm font-semibold text-gray-400 mb-2">Password</label>
              <div className="relative">
                <input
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="block text-sm font-semibold text-gray-400 mb-2">Confirm Password</label>
              <input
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
              className="btn btn-primary btn-lg w-full mt-4 btn-shimmer"
              disabled={!regAllowed || submitting}
            >
              {submitting ? '⏳ Launching...' : 'Launch Account'}
            </button>
          </form>

          <p className="text-center mt-8 text-gray-400 text-sm font-medium">
            Already part of the clash?{' '}
            <Link to="/login" className="text-orange-500 hover:text-orange-400 transition-colors">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

