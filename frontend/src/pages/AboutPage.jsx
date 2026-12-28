import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  Gamepad2,
  Info,
  Layers,
  LogIn,
  ScrollText,
  Star,
  Swords,
  Target,
  Trophy,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const BATTLE_MODES = [
  {
    key: '1v1',
    title: '1v1 Battle',
    description: 'Head-to-head real-time coding duel. Fastest correct solution wins.',
    icon: Swords,
    variant: 'orange',
    to: '/battle',
    upcoming: false,
  },
  {
    key: '2v2',
    title: '2v2 Team Battle',
    description: 'Team up with a friend and face another duo in real-time.',
    icon: Users,
    variant: 'purple',
    to: '/battle?mode=2v2',
    upcoming: false,
  },
  {
    key: 'custom',
    title: 'Custom Match',
    description: 'Choose your preferred mode, invite friends and play on your own terms.',
    icon: Target,
    variant: 'peach',
    upcoming: true,
    badgeClass: 'is-orange',
  },
  {
    key: 'error',
    title: 'Error Battle',
    description: 'Find and fix broken code faster with real test cases.',
    icon: Wrench,
    variant: 'lavender',
    upcoming: true,
    badgeClass: 'is-purple',
  },
];

const ARENA_RULES = [
  {
    num: '01',
    title: 'Choose a Challenge',
    description: 'Pick Easy (15 Coins), Medium (20 Coins), or Hard (30 Coins). Entry coins are staked when matchmaking begins.',
  },
  {
    num: '02',
    title: 'Code in Sandboxed Execution',
    description: 'Write and run your solution in a secure, isolated execution environment with fair CPU and memory limits.',
  },
  {
    num: '03',
    title: 'Win Coins, XP & Levels',
    description: 'Winners earn 2x coin rewards and XP to level up. Losers receive no coin reward, keeping stakes competitive.',
  },
  {
    num: '04',
    title: 'Explore Public Rankings',
    description: 'Anyone can browse the Global Leaderboard, Events, and Battle Modes. Sign in anytime to enter the arena.',
  },
];

function computeHighlightsFromData(lbList, probList) {
  const hasLb = Array.isArray(lbList);
  const hasProbs = Array.isArray(probList);
  let battles = 0;
  let rewards = 0;
  if (hasLb) {
    for (const u of lbList) {
      battles += u.battlesAttended || 0;
      rewards += u.totalCoins || 0;
    }
  }
  return {
    coders: hasLb ? lbList.length : null,
    problems: hasProbs ? probList.length : null,
    battles: hasLb ? battles : null,
    rewards: hasLb ? rewards : null,
  };
}

export default function AboutPage() {
  const { isLoggedIn } = useAuth();
  const [highlights, setHighlights] = useState(() =>
    computeHighlightsFromData(api.peekCache('/leaderboard'), api.peekCache('/problems'))
  );

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([api.getLeaderboard(), api.request('/problems')]).then(([lbRes, probRes]) => {
      if (cancelled) return;
      const lbData = lbRes.status === 'fulfilled' && Array.isArray(lbRes.value) ? lbRes.value : null;
      const probData = probRes.status === 'fulfilled' && Array.isArray(probRes.value) ? probRes.value : null;
      setHighlights((prev) => ({
        coders: lbData !== null ? lbData.length : prev.coders,
        problems: probData !== null ? probData.length : prev.problems,
        battles:
          lbData !== null ? lbData.reduce((sum, u) => sum + (u.battlesAttended || 0), 0) : prev.battles,
        rewards:
          lbData !== null ? lbData.reduce((sum, u) => sum + (u.totalCoins || 0), 0) : prev.rewards,
      }));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const statItems = [
    {
      key: 'coders',
      label: 'Coders',
      fullLabel: 'Total Coders',
      value: highlights.coders !== null ? highlights.coders.toLocaleString() : '—',
      icon: Users,
      variant: 'orange',
      title: 'Total ranked coders on CodeClash',
    },
    {
      key: 'problems',
      label: 'Problems',
      fullLabel: 'Problems',
      value: highlights.problems !== null ? highlights.problems.toLocaleString() : '—',
      icon: Code2,
      variant: 'purple',
      title: 'Total published coding problems',
    },
    {
      key: 'battles',
      label: 'Battles',
      fullLabel: 'Battles',
      value: highlights.battles !== null ? highlights.battles.toLocaleString() : '—',
      icon: Trophy,
      variant: 'gold',
      title: 'Cumulative battle appearances across ranked coders',
    },
    {
      key: 'rewards',
      label: 'Rewards',
      fullLabel: 'Rewards',
      value: highlights.rewards !== null ? highlights.rewards.toLocaleString() : '—',
      icon: Star,
      variant: 'amber',
      title: 'Total coins earned across ranked coders',
    },
  ];

  return (
    <div className="cc-abx-page">
      {/* Soft Decorative Top Pastel Wave */}
      <div className="cc-abx-wave-top" aria-hidden="true">
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path
            d="M0 105 C260 220, 560 70, 920 155 C1150 208, 1320 90, 1440 120 L1440 240 L0 240 Z"
            fill="url(#abxWaveTopGrad)"
          />
          <defs>
            <linearGradient id="abxWaveTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#efe7ff" stopOpacity="0.88" />
              <stop offset="48%" stopColor="#f9f4ff" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#ffebd8" stopOpacity="0.9" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <Navbar activePage="about" />

      <main className="page-content cc-abx-main">
        <PageContainer className="cc-abx-container">
          {/* Hero Section */}
          <header className="cc-abx-hero">
            <div className="cc-abx-hero-left">
              <span className="cc-abx-pill">
                <Info size={15} aria-hidden="true" />
                <span>About CodeClash</span>
              </span>

              <h1 className="cc-abx-title">
                Compete. Learn. <span>Conquer.</span>
              </h1>

              <p className="cc-abx-subtitle">
                CodeClash turns algorithmic problem-solving into fast-paced esports. Challenge coders 1v1, team up in
                2v2 squad battles, bid coins in weekly tournaments, and climb the global leaderboard.
              </p>

              <div className="cc-abx-hero-actions">
                {isLoggedIn ? (
                  <>
                    <Link to="/dashboard" className="cc-abx-btn-primary">
                      <span>Go to Dashboard</span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                    <Link to="/battle-mode" className="cc-abx-btn-secondary">
                      <Swords size={18} aria-hidden="true" />
                      <span>Battle Arena</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register" className="cc-abx-btn-primary">
                      <UserPlus size={18} aria-hidden="true" />
                      <span>Create Free Account</span>
                    </Link>
                    <Link to="/login" className="cc-abx-btn-secondary">
                      <LogIn size={18} aria-hidden="true" />
                      <span>Log In</span>
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="cc-abx-hero-art">
              <img
                src="/images/about-hero-developer.png"
                alt="3D developer celebrating coding victory with a laptop, code window, leaderboard, and golden trophy"
                className="cc-abx-hero-img"
              />
            </div>
          </header>

          {/* Battle Modes Section */}
          <section className="cc-abx-section" aria-labelledby="abx-modes-title">
            <div className="cc-abx-section-head">
              <div className="cc-abx-divider-title">
                <span className="cc-abx-line" aria-hidden="true" />
                <Gamepad2 size={28} className="cc-abx-head-icon is-orange" aria-hidden="true" />
                <h2 id="abx-modes-title">Battle Modes</h2>
                <span className="cc-abx-line" aria-hidden="true" />
              </div>
              <p>Multiple ways to compete, learn, and prove your skills.</p>
            </div>

            <div className="cc-abx-modes-grid">
              {BATTLE_MODES.map((mode, idx) => {
                const Icon = mode.icon;
                const inner = (
                  <>
                    <div className="cc-abx-mode-icon">
                      <Icon size={28} strokeWidth={2.2} aria-hidden="true" />
                    </div>
                    <div className="cc-abx-mode-title-row">
                      <h3>{mode.title}</h3>
                      {mode.upcoming && (
                        <span className={`cc-abx-upcoming ${mode.badgeClass}`}>Upcoming</span>
                      )}
                    </div>
                    <p>{mode.description}</p>
                  </>
                );

                return mode.to ? (
                  <Link
                    key={mode.key}
                    to={mode.to}
                    className={`cc-abx-mode-card cc-abx-mode-${mode.variant}`}
                    style={{ animationDelay: `${idx * 55}ms` }}
                  >
                    {inner}
                  </Link>
                ) : (
                  <article
                    key={mode.key}
                    className={`cc-abx-mode-card cc-abx-mode-${mode.variant} is-upcoming`}
                    style={{ animationDelay: `${idx * 55}ms` }}
                  >
                    {inner}
                  </article>
                );
              })}
            </div>
          </section>

          {/* Mission & Vision Section */}
          <section className="cc-abx-mv-grid" aria-label="Mission and Vision">
            <article className="cc-abx-mv-card cc-abx-mv-mission">
              <div className="cc-abx-mv-icon is-orange">
                <Target size={30} strokeWidth={2.2} aria-hidden="true" />
              </div>
              <div className="cc-abx-mv-copy">
                <h2>
                  Our <span>Mission</span>
                </h2>
                <p>
                  To build a competitive and collaborative coding platform that helps students and developers improve
                  their problem-solving skills through real-time challenges, tournaments, and a gamified learning
                  experience.
                </p>
              </div>
            </article>

            <article className="cc-abx-mv-card cc-abx-mv-vision">
              <div className="cc-abx-mv-icon is-purple">
                <Trophy size={30} strokeWidth={2.2} aria-hidden="true" />
              </div>
              <div className="cc-abx-mv-copy">
                <h2>
                  Our <span>Vision</span>
                </h2>
                <p>
                  To become a global platform for competitive programming and developer talent discovery, connecting
                  coders, colleges, and organizations through engaging and skill-based competitions.
                </p>
              </div>
            </article>
          </section>

          {/* Platform Highlights Section */}
          <section className="cc-abx-section" aria-labelledby="abx-highlights-title">
            <div className="cc-abx-section-head">
              <div className="cc-abx-divider-title">
                <span className="cc-abx-line" aria-hidden="true" />
                <Layers size={26} className="cc-abx-head-icon is-orange" aria-hidden="true" />
                <h2 id="abx-highlights-title">Platform Highlights</h2>
                <span className="cc-abx-line" aria-hidden="true" />
              </div>
            </div>

            <div className="cc-abx-stats-grid">
              {statItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.key}
                    className={`cc-abx-stat-card cc-abx-stat-${item.variant}`}
                    style={{ animationDelay: `${idx * 55}ms` }}
                    title={item.title}
                  >
                    <div className="cc-abx-stat-icon">
                      <Icon size={28} strokeWidth={2.2} aria-hidden="true" />
                    </div>
                    <div className="cc-abx-stat-meta">
                      <strong>{item.value}</strong>
                      <span>{item.fullLabel}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* How to Play & Arena Rules (Preserved from original About page) */}
          <section className="cc-abx-section" aria-labelledby="abx-rules-title">
            <div className="cc-abx-section-head">
              <div className="cc-abx-divider-title">
                <span className="cc-abx-line" aria-hidden="true" />
                <ScrollText size={24} className="cc-abx-head-icon is-purple" aria-hidden="true" />
                <h2 id="abx-rules-title">How to Play &amp; Arena Rules</h2>
                <span className="cc-abx-line" aria-hidden="true" />
              </div>
            </div>

            <div className="cc-abx-rules-grid">
              {ARENA_RULES.map((rule) => (
                <article key={rule.num} className="cc-abx-rule-card">
                  <span className="cc-abx-rule-num">{rule.num}</span>
                  <div>
                    <h3>{rule.title}</h3>
                    <p>{rule.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </PageContainer>
      </main>

      {/* Bottom Pastel Side Wave Accent */}
      <div className="cc-abx-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 130" preserveAspectRatio="none">
          <path
            d="M0 78 C240 20, 460 110, 760 64 C1040 18, 1250 100, 1440 42 L1440 130 L0 130 Z"
            fill="url(#abxWaveBotGrad)"
          />
          <defs>
            <linearGradient id="abxWaveBotGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffcf99" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#e8dcff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ffd4a8" stopOpacity="0.48" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}
