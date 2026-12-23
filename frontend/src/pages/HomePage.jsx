import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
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
  }, [splashPhase]);

  const showNav = splashPhase === 'shatter' || splashPhase === 'fading' || splashPhase === 'done';

  return (
    <div className={`cc-home-page ${showNav ? 'main-reveal-active' : ''}`}>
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

      <main className="page-content cc-home-main">
        <PageContainer>
          {/* Hero Split Section */}
          <section className="cc-home-hero">
            <div className="cc-home-hero-left">
              <div className="cc-home-pill">
                <span>⚡</span>
                <span>Competitive Coding Platform</span>
              </div>

              <h1 className="cc-home-title">
                Code. <span className="cc-home-accent">Compete.</span> Conquer.
              </h1>

              <p className="cc-home-subtitle">
                Master programming through challenging problems and real-time coding battles. Earn coins, unlock
                rewards, and climb the leaderboard.
              </p>

              <div className="cc-home-hero-actions">
                {!isLoggedIn ? (
                  <Link to="/register" className="btn btn-primary btn-lg cc-home-cta-primary">
                    Get Started Free →
                  </Link>
                ) : (
                  <Link to="/dashboard" className="btn btn-primary btn-lg cc-home-cta-primary">
                    Go to Dashboard →
                  </Link>
                )}
                <Link to="/about" className="btn btn-ghost btn-lg cc-home-cta-secondary">
                  ▷ How It Works
                </Link>
              </div>

              <div className="cc-home-stats-row">
                <div className="cc-home-stat">
                  <span className="cc-home-stat-icon cc-stat-ic-purple">👥</span>
                  <div>
                    <strong>10,000+</strong>
                    <small>Coders</small>
                  </div>
                </div>
                <div className="cc-home-stat">
                  <span className="cc-home-stat-icon cc-stat-ic-orange">&lt;/&gt;</span>
                  <div>
                    <strong>1,500+</strong>
                    <small>Problems</small>
                  </div>
                </div>
                <div className="cc-home-stat">
                  <span className="cc-home-stat-icon cc-stat-ic-gold">🏆</span>
                  <div>
                    <strong>250+</strong>
                    <small>Events</small>
                  </div>
                </div>
                <div className="cc-home-stat">
                  <span className="cc-home-stat-icon cc-stat-ic-amber">⭐</span>
                  <div>
                    <strong>50+</strong>
                    <small>Rewards</small>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Hero Illustration */}
            <div className="cc-home-hero-visual" aria-hidden="true">
              <div className="cc-home-visual-aura"></div>
              <div className="cc-home-visual-stage">
                <div className="cc-home-code-float">&lt;/&gt;</div>
                <div className="cc-home-plant">🪴</div>
                <div className="cc-home-laptop">
                  <div className="cc-home-laptop-screen">
                    <div className="cc-home-code-line w70 c-orange"></div>
                    <div className="cc-home-code-line w50 c-blue"></div>
                    <div className="cc-home-code-line w85 c-purple"></div>
                    <div className="cc-home-code-line w60 c-green"></div>
                    <div className="cc-home-code-line w40 c-orange"></div>
                    <span className="cc-home-screen-tag">&lt;/&gt;</span>
                  </div>
                  <div className="cc-home-laptop-base"></div>
                </div>
                <div className="cc-home-coin-float">🪙</div>
                <div className="cc-home-trophy-float">🏆</div>
                <div className="cc-home-pedestal"></div>
              </div>
            </div>
          </section>

          {/* 4 Feature Cards */}
          <section className="cc-home-features">
            <div className="cc-home-feature-card cc-feat-orange">
              <div className="cc-home-feat-icon">⚔️</div>
              <h3>1v1 Code Battles</h3>
              <p>Challenge other programmers in real-time coding duels. Fastest correct solution wins.</p>
            </div>
            <div className="cc-home-feature-card cc-feat-green">
              <div className="cc-home-feat-icon">🪙</div>
              <h3>Earn Coins</h3>
              <p>Solve problems, complete lessons, and win battles to earn coins and unlock rewards.</p>
            </div>
            <div className="cc-home-feature-card cc-feat-purple">
              <div className="cc-home-feat-icon">🏆</div>
              <h3>Leaderboard</h3>
              <p>Compete with your peers and climb to the top of the department ranking.</p>
            </div>
            <div className="cc-home-feature-card cc-feat-blue">
              <div className="cc-home-feat-icon">🛡️</div>
              <h3>Secure Execution</h3>
              <p>Your code runs in sandboxed containers with CPU and memory limits for safe execution.</p>
            </div>
          </section>

          {/* Bottom Ready CTA Banner */}
          {!isLoggedIn && (
            <section className="cc-home-bottom-cta">
              <div className="cc-home-cta-target" aria-hidden="true">
                🎯
              </div>
              <div className="cc-home-cta-content">
                <h2>
                  Ready to <span className="cc-home-accent">level up</span> your coding?
                </h2>
                <p>Join thousands of CS students already competing on CodeClash.</p>
                <Link to="/register" className="btn btn-primary btn-lg cc-home-cta-primary">
                  Create Free Account →
                </Link>
              </div>
            </section>
          )}
        </PageContainer>
      </main>
    </div>
  );
}
