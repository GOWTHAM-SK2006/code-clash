import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  ArrowRight,
  Play,
  Users,
  Code2,
  Trophy,
  Star,
  Swords,
  Coins,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SPLASH_KEY = 'cc_splash_seen';

const FEATURES = [
  {
    icon: Swords,
    title: '1v1 Code Battles',
    description: 'Challenge other programmers in real-time coding duels. Fastest correct solution wins.',
    color: 'orange',
  },
  {
    icon: Coins,
    title: 'Earn Coins',
    description: 'Solve problems, complete lessons, and win battles to earn coins and unlock rewards.',
    color: 'green',
  },
  {
    icon: Trophy,
    title: 'Leaderboard',
    description: 'Compete with your peers and climb to the top of the department ranking.',
    color: 'purple',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Execution',
    description: 'Your code runs in sandboxed containers with CPU and memory limits for safe execution.',
    color: 'blue',
  },
];

function HeroIllustration() {
  return (
    <div className="cc-home-hero-visual" aria-hidden="true">
      <div className="cc-home-art-circle" />
      <div className="cc-home-code-float">&lt;/&gt;</div>

      <div className="cc-home-plant">
        <span />
        <span />
        <span />
        <div />
      </div>

      <div className="cc-home-laptop">
        <div className="cc-home-laptop-screen">
          <div className="cc-home-code-lines">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <span className="cc-home-screen-tag">&lt;/&gt;</span>
        </div>
        <div className="cc-home-laptop-base" />
      </div>

      <div className="cc-home-coin-badge">&lt;/&gt;</div>

      <div className="cc-home-trophy-wrap">
        <Trophy size={64} fill="#ffad22" stroke="#e77a00" strokeWidth={1.6} />
        <span>★</span>
      </div>

      <div className="cc-home-books">
        <div />
        <div />
      </div>
    </div>
  );
}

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

  const [stats, setStats] = useState(() => {
    const lb = api.peekCache('/leaderboard');
    const probs = api.peekCache('/problems');
    const evs = api.peekCache('/events');
    return {
      coders: Array.isArray(lb) ? lb.length : null,
      problems: Array.isArray(probs) ? probs.length : null,
      events: Array.isArray(evs) ? evs.length : null,
    };
  });

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([api.getLeaderboard(), api.request('/problems'), api.request('/events')]).then(
      ([lbRes, probRes, evRes]) => {
        if (cancelled) return;
        setStats({
          coders: lbRes.status === 'fulfilled' && Array.isArray(lbRes.value) ? lbRes.value.length : 0,
          problems: probRes.status === 'fulfilled' && Array.isArray(probRes.value) ? probRes.value.length : 0,
          events: evRes.status === 'fulfilled' && Array.isArray(evRes.value) ? evRes.value.length : 0,
        });
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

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
        <PageContainer className="cc-home-container">
          {/* Hero Split Section */}
          <section className="cc-home-hero">
            <div className="cc-home-hero-left">
              <div className="cc-home-pill">
                <Zap size={16} fill="currentColor" />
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
                    Get Started Free <ArrowRight size={19} />
                  </Link>
                ) : (
                  <Link to="/dashboard" className="btn btn-primary btn-lg cc-home-cta-primary">
                    Go to Dashboard <ArrowRight size={19} />
                  </Link>
                )}
                <Link to="/about" className="btn btn-ghost btn-lg cc-home-cta-secondary">
                  <Play size={17} /> How It Works
                </Link>
              </div>

              <div className="cc-home-stats-row">
                <div className="cc-home-stat">
                  <Users className="cc-stat-ic-purple" size={28} />
                  <div>
                    <strong>{stats.coders !== null ? stats.coders.toLocaleString() : '—'}</strong>
                    <small>Coders</small>
                  </div>
                </div>
                <div className="cc-home-stat">
                  <Code2 className="cc-stat-ic-orange" size={28} />
                  <div>
                    <strong>{stats.problems !== null ? stats.problems.toLocaleString() : '—'}</strong>
                    <small>Problems</small>
                  </div>
                </div>
                <div className="cc-home-stat">
                  <Trophy className="cc-stat-ic-orange" size={28} />
                  <div>
                    <strong>{stats.events !== null ? stats.events.toLocaleString() : '—'}</strong>
                    <small>Events</small>
                  </div>
                </div>
                <div className="cc-home-stat">
                  <Star className="cc-stat-ic-amber" size={28} />
                  <div>
                    <strong>30 Coins</strong>
                    <small>Daily Reward</small>
                  </div>
                </div>
              </div>
            </div>

            <HeroIllustration />
          </section>

          {/* 4 Feature Cards */}
          <section className="cc-home-features">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <article key={f.title} className={`cc-home-feature-card cc-feat-${f.color}`}>
                  <div className="cc-home-feat-icon">
                    <Icon size={26} strokeWidth={2.3} />
                  </div>
                  <h3>{f.title}</h3>
                  <p>{f.description}</p>
                </article>
              );
            })}
          </section>

          {/* Bottom Ready CTA Banner */}
          {!isLoggedIn && (
            <section className="cc-home-bottom-cta">
              <div className="cc-home-target-art" aria-hidden="true">
                <div className="cc-home-target">
                  <div>
                    <div />
                  </div>
                </div>
                <span className="cc-home-target-arrow">➤</span>
              </div>
              <div className="cc-home-cta-content">
                <h2>
                  Ready to <span className="cc-home-accent">level up</span> your coding?
                </h2>
                <p>Join CS coders already competing on CodeClash.</p>
                <Link to="/register" className="btn btn-primary btn-lg cc-home-cta-primary">
                  Create Free Account <ArrowRight size={19} />
                </Link>
              </div>
            </section>
          )}
        </PageContainer>
      </main>
    </div>
  );
}
