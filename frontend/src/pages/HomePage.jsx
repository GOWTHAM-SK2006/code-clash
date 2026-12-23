import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const SPLASH_KEY = 'cc_splash_seen';

export default function HomePage() {
  const { isLoggedIn } = useAuth();
  const [splashPhase, setSplashPhase] = useState(() => {
    try {
      return sessionStorage.getItem(SPLASH_KEY) === '1' ? 'done' : 'init';
    } catch {
      return 'init';
    }
  });
  const [charOffsets] = useState(() =>
    'CodeClash'.split('').map(() => ({
      tx: `${(Math.random() - 0.5) * 800}px`,
      ty: `${(Math.random() - 0.5) * 800}px`,
      tr: `${(Math.random() - 0.5) * 1080}deg`,
    }))
  );
  const [shatteredCount, setShatteredCount] = useState(0);

  useEffect(() => {
    if (splashPhase === 'done') return;
    try {
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {}
    const t1 = setTimeout(() => setSplashPhase('strike'), 100);
    const t2 = setTimeout(() => setSplashPhase('burn'), 300);
    const t3 = setTimeout(() => {
      setSplashPhase('shatter');
      'CodeClash'.split('').forEach((_, i) => {
        setTimeout(() => setShatteredCount((c) => Math.max(c, i + 1)), i * 25);
      });
      setTimeout(() => setSplashPhase('fading'), 600);
      setTimeout(() => setSplashPhase('done'), 1400);
    }, 2800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const showNav = splashPhase === 'shatter' || splashPhase === 'fading' || splashPhase === 'done';

  return (
    <div className={showNav ? 'main-reveal-active' : ''}>
      {splashPhase !== 'done' && (
        <div
          id="clash-splash"
          className="splash-overlay"
          style={{ opacity: splashPhase === 'fading' ? 0 : 1 }}
        >
          <div id="splash-flash" className={`splash-flash ${splashPhase !== 'init' ? 'active' : ''}`}></div>
          <div className={`splash-lightning ${splashPhase !== 'init' ? 'active' : ''}`} id="splash-bolt"></div>
          <div
            className={`splash-text ${
              splashPhase === 'burn' || splashPhase === 'shatter' || splashPhase === 'fading' ? 'active' : ''
            }`}
            id="splash-title"
          >
            {'CodeClash'.split('').map((ch, i) => (
              <span
                key={i}
                className={`splash-char ${i < shatteredCount ? 'shatter' : ''}`}
                style={{
                  '--tx': charOffsets[i].tx,
                  '--ty': charOffsets[i].ty,
                  '--tr': charOffsets[i].tr,
                }}
              >
                {ch}
              </span>
            ))}
          </div>
        </div>
      )}

      <div style={{ opacity: showNav ? 1 : 0, transition: 'opacity 0.4s ease' }}>
        <Navbar activePage="home" />
      </div>

      <main className="page-content">
        <div className="container">
          <section className="hero">
            <h1>
              Code. <span className="highlight">Compete.</span> Conquer.
            </h1>
            <p>
              Master programming through challenging problems and real-time coding battles. Earn coins and climb the
              leaderboard.
            </p>
            {!isLoggedIn ? (
              <div className="hero-actions">
                <Link to="/register" className="btn btn-primary btn-lg">
                  Get Started Free
                </Link>
              </div>
            ) : (
              <div className="hero-actions">
                <Link to="/dashboard" className="btn btn-primary btn-lg">
                  Go to Dashboard
                </Link>
              </div>
            )}
          </section>

          <section className="features-grid">
            <div className="feature-card card-glow">
              <span className="feature-icon">⚔️</span>
              <h3>1v1 Code Battles</h3>
              <p>Challenge other programmers in real-time coding duels. Fastest correct solution wins.</p>
            </div>
            <div className="feature-card card-glow">
              <span className="feature-icon">🪙</span>
              <h3>Earn Coins</h3>
              <p>Solve problems, complete lessons, and win battles to earn coins and unlock rewards.</p>
            </div>
            <div className="feature-card card-glow">
              <span className="feature-icon">🏆</span>
              <h3>Leaderboard</h3>
              <p>Compete with your peers and climb to the top of the department ranking.</p>
            </div>
            <div className="feature-card card-glow">
              <span className="feature-icon">🔒</span>
              <h3>Secure Execution</h3>
              <p>Your code runs in sandboxed containers with CPU and memory limits for safe execution.</p>
            </div>
          </section>

          {!isLoggedIn && (
            <section style={{ textAlign: 'center', marginTop: '5rem', padding: '3rem 0' }}>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '1rem' }}>
                Ready to <span style={{ color: 'var(--accent)' }}>level up</span> your coding?
              </h2>
              <p
                style={{
                  color: 'var(--text-secondary)',
                  marginBottom: '2rem',
                  maxWidth: '500px',
                  marginLeft: 'auto',
                  marginRight: 'auto',
                }}
              >
                Join thousands of CS students already competing on CodeClash.
              </p>
              <Link to="/register" className="btn btn-primary btn-lg">
                Create Free Account
              </Link>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

