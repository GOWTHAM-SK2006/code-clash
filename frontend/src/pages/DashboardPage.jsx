import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Clock,
  Code2,
  Flag,
  Flame,
  Star,
  Swords,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import CoinRewardBurst from '../components/CoinRewardBurst';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { promptLoginRequired } from '../components/GlobalOverlays';
import { unlockCoinAudio } from '../utils/coinSound';

function CoinGlyph({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#FDE68A" stroke="#F59E0B" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="6" fill="#FBBF24" stroke="#D97706" strokeWidth="1.3" />
      <circle cx="12" cy="12" r="2.2" fill="#FEF3C7" />
    </svg>
  );
}

function MiniTrophyGlyph({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="dxTrophyGrad" x1="12" y1="8" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE97D" />
          <stop offset="50%" stopColor="#FFB300" />
          <stop offset="100%" stopColor="#E66A00" />
        </linearGradient>
      </defs>
      <path d="M13 13H8.5C6.5 13 6 16.5 7 19.5C8 22.8 11 24.5 14.5 24.5" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M35 13H39.5C41.5 13 42 16.5 41 19.5C40 22.8 37 24.5 33.5 24.5" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M12.5 9H35.5V21C35.5 28.4 30.3 33.5 24 33.5C17.7 33.5 12.5 28.4 12.5 21V9Z" fill="url(#dxTrophyGrad)" />
      <ellipse cx="24" cy="9" rx="11.5" ry="2.6" fill="#FFE885" />
      <rect x="21" y="33" width="6" height="6" rx="1.2" fill="#F59E0B" />
      <rect x="14.5" y="38.5" width="19" height="5" rx="2.5" fill="#D97706" />
    </svg>
  );
}

function ArenaCardWave({ variant }) {
  const colors = {
    orange: ['#ffdcb8', '#ffeede'],
    purple: ['#e4d2ff', '#f3ebff'],
    blue: ['#cfe8ff', '#eaf5ff'],
    green: ['#c7f3db', '#e7fbf0'],
  };
  const [c1, c2] = colors[variant] || colors.orange;
  return (
    <svg className="cc-dx-arena-wave" viewBox="0 0 320 130" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M0 55 C70 20, 145 88, 225 46 C265 25, 295 36, 320 26 L320 0 L0 0 Z"
        fill={c1}
        opacity="0.58"
      />
      <path
        d="M0 78 C85 38, 170 104, 260 58 C288 44, 305 48, 320 42 L320 0 L0 0 Z"
        fill={c2}
        opacity="0.45"
      />
    </svg>
  );
}

export default function DashboardPage() {
  const { user, isLoggedIn, updateUser } = useAuth();
  const [dash, setDash] = useState(() => (isLoggedIn ? api.peekCache('/users/dashboard') : null));
  const [events, setEvents] = useState(() => api.peekCache('/events') || []);
  const [eventsLoaded, setEventsLoaded] = useState(() => Boolean(api.peekCache('/events')));
  const [loading, setLoading] = useState(() => (isLoggedIn ? !api.peekCache('/users/dashboard') : false));
  const [error, setError] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [checkInError, setCheckInError] = useState('');
  const [countdownSeconds, setCountdownSeconds] = useState(0);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [coinFx, setCoinFx] = useState(null);
  const [animatedCoins, setAnimatedCoins] = useState(null);
  const [walletImpact, setWalletImpact] = useState(false);
  const [floatingReward, setFloatingReward] = useState(null);

  const checkInBtnRef = useRef(null);
  const checkInCardRef = useRef(null);
  const totalCoinsCardRef = useRef(null);
  const totalCoinsIconRef = useRef(null);
  const claimingRef = useRef(false);
  const countRafRef = useRef(0);
  const cleanupTimersRef = useRef([]);

  useEffect(() => {
    return () => {
      if (countRafRef.current) cancelAnimationFrame(countRafRef.current);
      cleanupTimersRef.current.forEach((id) => clearTimeout(id));
      cleanupTimersRef.current = [];
    };
  }, []);

  const parseTimerSeconds = (timerStr) => {
    if (!timerStr || timerStr === 'READY') return 0;
    const parts = timerStr.split(':');
    return (
      (parseInt(parts[0], 10) || 0) * 3600 +
      (parseInt(parts[1], 10) || 0) * 60 +
      (parseInt(parts[2], 10) || 0)
    );
  };

  const formatCountdown = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const loadDashboard = useCallback(async () => {
    if (isLoggedIn && !api.peekCache('/users/dashboard')) {
      setLoading(true);
    }
    setError('');

    const eventsPromise = api
      .request('/events')
      .then((ev) => {
        setEvents(Array.isArray(ev) ? ev : []);
      })
      .catch(() => {})
      .finally(() => setEventsLoaded(true));

    if (!isLoggedIn) {
      setDash(null);
      setLoading(false);
      await eventsPromise;
      return;
    }

    try {
      const data = await api.getDashboard();
      setDash(data);
      setAvatarFailed(false);
      setCountdownSeconds(parseTimerSeconds(data.checkInTimer));
      if (data.displayName || data.username) {
        updateUser({
          username: data.username || user?.username,
          displayName: data.displayName || user?.displayName,
        });
      }
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }

    await eventsPromise;
  }, [isLoggedIn, updateUser, user?.username, user?.displayName]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (countdownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          setDash((d) => (d ? { ...d, checkInTimer: 'READY' } : d));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [countdownSeconds > 0]);

  const animateCoinCount = useCallback((fromVal, toVal, durationMs = 760) => {
    if (countRafRef.current) cancelAnimationFrame(countRafRef.current);
    const start = performance.now();
    const diff = toVal - fromVal;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setAnimatedCoins(Math.round(fromVal + diff * eased));
      if (p < 1) {
        countRafRef.current = requestAnimationFrame(tick);
      } else {
        setAnimatedCoins(null);
        countRafRef.current = 0;
      }
    };
    countRafRef.current = requestAnimationFrame(tick);
  }, []);

  const handleFirstCoinArrive = useCallback(() => {
    if (!coinFx) return;
    setWalletImpact(true);
    setFloatingReward(`+${coinFx.reward} Coins`);
    animateCoinCount(coinFx.fromCoins, coinFx.toCoins, 780);
    setDash((prev) => (prev ? { ...prev, totalCoins: coinFx.toCoins } : prev));
  }, [coinFx, animateCoinCount]);

  const handleCoinFxComplete = useCallback(() => {
    setCoinFx(null);
    const t1 = setTimeout(() => setWalletImpact(false), 900);
    const t2 = setTimeout(() => setFloatingReward(null), 1350);
    cleanupTimersRef.current.push(t1, t2);
  }, []);

  const handleCheckIn = async () => {
    if (!isLoggedIn) {
      promptLoginRequired();
      return;
    }
    if (claimingRef.current || coinFx) return;

    // Unlock Web Audio API inside the user's click gesture
    unlockCoinAudio();
    claimingRef.current = true;
    setCheckInError('');
    setClaiming(true);

    const prevCoins = Number(dash?.totalCoins ?? 0);
    const sourceEl = checkInBtnRef.current || checkInCardRef.current;
    const sourceRect = sourceEl ? sourceEl.getBoundingClientRect() : null;

    try {
      const res = await api.checkIn();

      // Always read the authoritative updated coin balance from the backend
      let nextCoins = Number(res?.totalCoins);
      if (!Number.isFinite(nextCoins)) {
        const freshDash = await api.getDashboard();
        nextCoins = Number(freshDash?.totalCoins ?? prevCoins);
        setDash(freshDash);
      } else {
        setDash((prev) =>
          prev
            ? {
                ...prev,
                checkInTimer: '12:00:00',
              }
            : prev
        );
      }

      const reward = Number.isFinite(Number(res?.reward))
        ? Number(res.reward)
        : Math.max(0, nextCoins - prevCoins);

      setCountdownSeconds(12 * 3600);

      const targetEl = totalCoinsIconRef.current || totalCoinsCardRef.current;
      const targetRect = targetEl ? targetEl.getBoundingClientRect() : null;

      if (sourceRect && targetRect && reward > 0) {
        // Hold displayed balance at prevCoins until coins arrive at the Total Coins card
        setAnimatedCoins(prevCoins);
        setCoinFx({
          id: Date.now(),
          sourceRect,
          targetRect,
          fromCoins: prevCoins,
          toCoins: nextCoins,
          reward,
        });
      } else {
        setDash((prev) => (prev ? { ...prev, totalCoins: nextCoins } : prev));
      }
    } catch (err) {
      setCheckInError(err?.message || 'Unable to claim daily reward right now.');
    } finally {
      claimingRef.current = false;
      setClaiming(false);
    }
  };

  const displayName = !isLoggedIn
    ? 'Guest Explorer'
    : dash?.displayName || dash?.username || user?.displayName || user?.username || '...';
  const avatarSrc = dash?.avatarUrl || user?.avatarUrl || '';
  const showAvatarImg = Boolean(avatarSrc) && !avatarFailed;
  const avatarInitial = displayName !== '...' ? displayName.trim().charAt(0).toUpperCase() : 'U';

  const level = dash?.level ?? 1;
  const currentXp = dash?.currentLevelXp ?? 0;
  const nextXp = dash?.nextLevelXp ?? 250;
  const xpPercent = Math.min(100, Math.max(0, dash?.xpProgressPercent ?? 0));
  const xpNeeded = Math.max(0, nextXp - currentXp);
  const rankText = dash ? `#${(dash.userRank ?? 1).toLocaleString()}` : '—';

  const isCheckInReady = dash?.checkInTimer === 'READY' && countdownSeconds <= 0;
  const activeEvent = events.find((e) => e.phase && e.phase.includes('LIVE')) || events[0];
  let eventStatus = 'Upcoming';
  if (activeEvent?.phase === 'BIDDING_LIVE') eventStatus = 'Live Bidding';
  else if (activeEvent?.phase === 'CONTEST_LIVE') eventStatus = 'Contest Live';

  const recentBattles = (dash?.recentBattles || []).slice(0, 3);

  const missions = [
    {
      id: 'missionCheckIn',
      icon: CoinGlyph,
      isGlyph: true,
      color: 'amber',
      name: 'Daily Check-in',
      reward: '+30 Coins',
      done: dash ? dash.checkInTimer !== 'READY' : false,
      doneLabel: 'Done',
      pendingLabel: 'Ready',
    },
    {
      id: 'missionBattle',
      icon: Swords,
      color: 'purple',
      name: 'Arena Contender',
      reward: '+50 XP',
      done: (dash?.totalBattles || 0) >= 1,
      doneLabel: 'Done',
      pendingLabel: 'Pending',
    },
    {
      id: 'missionProblem',
      icon: Code2,
      color: 'blue',
      name: 'Algorithm Solver',
      reward: '+100 XP',
      done: (dash?.problemsSolved || 0) >= 1,
      doneLabel: 'Done',
      pendingLabel: 'Pending',
    },
    {
      id: 'missionSquad',
      icon: Users,
      color: 'indigo',
      name: 'Squad Network',
      reward: '+20 XP',
      done: (dash?.friendsCount || 0) >= 1,
      doneLabel: 'Done',
      pendingLabel: 'Pending',
    },
  ];

  return (
    <div className="cc-dx-page">
      {/* Decorative Pastel Background Waves */}
      <div className="cc-dx-wave-top" aria-hidden="true">
        <svg viewBox="0 0 1440 420" preserveAspectRatio="none">
          <path
            d="M0 70 C180 20, 290 250, 480 210 C700 165, 920 120, 1180 185 C1320 220, 1390 130, 1440 80 L1440 420 L0 420 Z"
            fill="url(#dxBgLeft)"
          />
          <defs>
            <linearGradient id="dxBgLeft" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#e8dcff" stopOpacity="0.6" />
              <stop offset="48%" stopColor="#f8f5ff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ffe4c8" stopOpacity="0.62" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <Navbar activePage="dashboard" />

      <main className="page-content cc-dx-main">
        <PageContainer className="cc-dx-container">
          {!isLoggedIn && (
            <div className="cc-dx-public-banner" role="region" aria-label="Public Preview">
              <div>
                <strong>Public Dashboard Preview</strong> — Log in or create an account to track your coins, XP,
                battles, and daily missions.
              </div>
              <div className="cc-dx-banner-actions">
                <Link to="/login" className="cc-dx-btn-outline-sm">
                  Log In
                </Link>
                <Link to="/register" className="cc-dx-btn-orange-sm">
                  Sign Up
                </Link>
              </div>
            </div>
          )}

          {error && isLoggedIn && (
            <div className="cc-dx-error" role="alert">
              <span>{error}</span>
              <button className="cc-dx-btn-orange-sm" type="button" onClick={loadDashboard}>
                Retry
              </button>
            </div>
          )}

          {/* 1. Player Welcome + 4 Equal Statistics Cards */}
          <section className="cc-dx-hero-row" aria-label="Player Overview">
            <div className="cc-dx-identity">
              <div className="cc-dx-avatar-ring">
                <div className="cc-dx-avatar-inner">
                  {showAvatarImg ? (
                    <img
                      src={avatarSrc}
                      alt={displayName}
                      className="cc-avatar-img"
                      onError={() => setAvatarFailed(true)}
                    />
                  ) : (
                    <span>{avatarInitial}</span>
                  )}
                </div>
              </div>
              <div className="cc-dx-identity-meta">
                <span className="cc-dx-welcome">Welcome back,</span>
                <h1 className="cc-dx-username">{displayName}</h1>
                <span className="cc-dx-level-pill is-sm">LVL {level}</span>
              </div>
            </div>

            <div className="cc-dx-stats-grid">
              <article
                ref={totalCoinsCardRef}
                className={`cc-dx-stat-card cc-dx-stat-coins ${walletImpact ? 'is-coin-impact' : ''}`}
              >
                {floatingReward && (
                  <span className="cc-dx-coin-delta" role="status" aria-live="polite">
                    {floatingReward}
                  </span>
                )}
                <div ref={totalCoinsIconRef} className="cc-dx-stat-icon">
                  <CoinGlyph size={28} />
                </div>
                <div className="cc-dx-stat-body">
                  <strong>
                    {animatedCoins !== null
                      ? animatedCoins.toLocaleString()
                      : dash
                      ? (dash.totalCoins ?? 0).toLocaleString()
                      : '—'}
                  </strong>
                  <span>Total Coins</span>
                </div>
              </article>

              <article className="cc-dx-stat-card cc-dx-stat-rank">
                <div className="cc-dx-stat-icon">
                  <Trophy size={26} strokeWidth={2.2} fill="#FBBF24" color="#EA9A08" aria-hidden="true" />
                </div>
                <div className="cc-dx-stat-body">
                  <strong>{rankText}</strong>
                  <span>Current Rank</span>
                </div>
              </article>

              <article className="cc-dx-stat-card cc-dx-stat-xp">
                <div className="cc-dx-stat-icon">
                  <Zap size={26} strokeWidth={2.2} fill="#FFA726" color="#F36B0B" aria-hidden="true" />
                </div>
                <div className="cc-dx-stat-body">
                  <strong>{dash ? (dash.totalXp ?? 0).toLocaleString() : '—'}</strong>
                  <span>Total XP</span>
                </div>
              </article>

              <article className="cc-dx-stat-card cc-dx-stat-level">
                <div className="cc-dx-stat-icon">
                  <Star size={26} strokeWidth={2.1} fill="#FACC15" color="#E59A00" aria-hidden="true" />
                </div>
                <div className="cc-dx-stat-body">
                  <strong>{dash ? level.toLocaleString() : '—'}</strong>
                  <span>Player Level</span>
                </div>
              </article>
            </div>
          </section>

          {/* 2. Player Progression Bar */}
          <section className="cc-dx-progression" aria-label="Player Progression">
            <div className="cc-dx-prog-left">
              <span className="cc-dx-prog-icon">
                <BarChart3 size={24} strokeWidth={2.4} aria-hidden="true" />
              </span>
              <div>
                <h2>Player Progression</h2>
                <p>Earn XP from problems and arena battles</p>
              </div>
            </div>

            <div className="cc-dx-prog-center">
              <span className="cc-dx-level-pill">LVL {level}</span>
              <div className="cc-dx-xp-track" role="progressbar" aria-valuenow={xpPercent} aria-valuemin={0} aria-valuemax={100}>
                <div className="cc-dx-xp-fill" style={{ width: `${xpPercent}%` }} />
              </div>
            </div>

            <div className="cc-dx-xp-readout">
              <strong>{currentXp.toLocaleString()} XP</strong>
              <span className="cc-dx-xp-sep">/</span>
              <span className="cc-dx-xp-target">{nextXp.toLocaleString()} XP</span>
              <span className="cc-dx-xp-rem">
                ({xpNeeded.toLocaleString()} XP to Level {level + 1})
              </span>
            </div>
          </section>

          {/* 3. Battle Arena (4 Color-Themed Cards) */}
          <section className="cc-dx-section" aria-label="Battle Arena">
            <div className="cc-dx-sec-head">
              <div className="cc-dx-sec-title">
                <Swords size={26} className="cc-dx-head-ic is-purple" aria-hidden="true" />
                <h2>
                  Battle <span>Arena</span>
                </h2>
              </div>
              <span className="cc-dx-sec-hint">Choose a mode to deploy</span>
            </div>

            <div className="cc-dx-arena-grid">
              <Link to="/battle" className="cc-dx-arena-card cc-dx-arena-orange">
                <ArenaCardWave variant="orange" />
                <div className="cc-dx-arena-icon">
                  <Swords size={30} strokeWidth={2.3} aria-hidden="true" />
                </div>
                <h3>1v1 Battle</h3>
                <p>Head-to-head real-time coding duel.</p>
                <span className="cc-dx-arena-btn is-orange">
                  Play 1v1 <ArrowRight size={16} aria-hidden="true" />
                </span>
              </Link>

              <Link to="/battle?mode=2v2" className="cc-dx-arena-card cc-dx-arena-purple">
                <ArenaCardWave variant="purple" />
                <div className="cc-dx-arena-icon">
                  <Users size={30} strokeWidth={2.3} aria-hidden="true" />
                </div>
                <h3>2v2 Team Battle</h3>
                <p>Team up with a partner against a rival duo.</p>
                <span className="cc-dx-arena-btn is-purple">
                  Play 2v2 <ArrowRight size={16} aria-hidden="true" />
                </span>
              </Link>

              <div className="cc-dx-arena-card cc-dx-arena-blue is-upcoming" aria-disabled="true">
                <ArenaCardWave variant="blue" />
                <span className="cc-dx-upcoming-badge">UPCOMING</span>
                <div className="cc-dx-arena-icon">
                  <Target size={30} strokeWidth={2.3} aria-hidden="true" />
                </div>
                <h3>Custom Match</h3>
                <p>Host a private lobby or challenge friends.</p>
                <span className="cc-dx-arena-btn is-upcoming">Coming Soon</span>
              </div>

              <div className="cc-dx-arena-card cc-dx-arena-green is-upcoming" aria-disabled="true">
                <ArenaCardWave variant="green" />
                <span className="cc-dx-upcoming-badge">UPCOMING</span>
                <div className="cc-dx-arena-icon">
                  <Code2 size={30} strokeWidth={2.5} aria-hidden="true" />
                </div>
                <h3>Error Battle</h3>
                <p>Find and fix broken code against the clock.</p>
                <span className="cc-dx-arena-btn is-upcoming">Coming Soon</span>
              </div>
            </div>
          </section>

          {/* 4. Recent Battles & 5. Events & Daily Missions */}
          <div className="cc-dx-two-col">
            <section className="cc-dx-panel" aria-label="Recent Battles">
              <div className="cc-dx-panel-head">
                <div className="cc-dx-panel-title">
                  <Clock size={21} aria-hidden="true" />
                  <h2>
                    Recent <span>Battles</span>
                  </h2>
                </div>
                <div className="cc-dx-panel-right">
                  <span className="cc-dx-sec-hint">Latest 3 matches</span>
                  {isLoggedIn && recentBattles.length > 0 && (
                    <Link to="/profile" className="cc-dx-link">
                      History <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>

              <div className="cc-dx-recent-list">
                {!isLoggedIn ? (
                  <div className="cc-dx-state">
                    <span>Log in to view your personal battle history.</span>
                    <button type="button" className="cc-dx-btn-orange-sm" onClick={promptLoginRequired}>
                      Log In to View
                    </button>
                  </div>
                ) : loading && !dash ? (
                  <div className="cc-dx-state">Loading recent battles...</div>
                ) : error && !dash ? (
                  <div className="cc-dx-state">Could not load recent battles.</div>
                ) : recentBattles.length === 0 ? (
                  <div className="cc-dx-state">
                    <span>No battles fought yet.</span>
                    <Link to="/battle" className="cc-dx-btn-orange-sm">
                      Start First Battle
                    </Link>
                  </div>
                ) : (
                  recentBattles.map((b, idx) => {
                    const isWin = b.result === 'WON';
                    const isDraw = b.result === 'DRAW';
                    const isCancel = b.result === 'CANCELLED';
                    const isLive = b.result === 'IN_PROGRESS';
                    const badgeClass = isWin
                      ? 'is-won'
                      : isDraw
                      ? 'is-draw'
                      : isCancel
                      ? 'is-cancel'
                      : isLive
                      ? 'is-live'
                      : 'is-lost';
                    const resultLabel = isWin
                      ? 'VICTORY'
                      : isDraw
                      ? 'DRAW'
                      : isCancel
                      ? 'CANCELLED'
                      : isLive
                      ? 'LIVE'
                      : 'DEFEAT';
                    const dateStr = b.date
                      ? new Date(b.date).toLocaleDateString(undefined, {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Recently';
                    const modeStr = (b.mode || '1v1').toLowerCase();

                    return (
                      <article
                        key={b.id || idx}
                        className="cc-dx-battle-row"
                        style={{ animationDelay: `${idx * 60}ms` }}
                      >
                        <div className="cc-dx-battle-left">
                          <span className={`cc-dx-mode-chip ${modeStr === '2v2' ? 'is-2v2' : 'is-1v1'}`}>
                            {modeStr}
                          </span>
                          <div className="cc-dx-battle-meta">
                            <strong>
                              vs. {b.opponentName || 'Opponent'}
                              {b.opponentType === 'AI' && (
                                <span
                                  style={{
                                    marginLeft: '6px',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    borderRadius: '999px',
                                    background: 'rgba(255, 121, 0, 0.16)',
                                    color: '#ff922b',
                                    border: '1px solid rgba(255, 121, 0, 0.35)',
                                    verticalAlign: 'middle',
                                  }}
                                >
                                  AI
                                </span>
                              )}
                            </strong>
                            <span>{dateStr}</span>
                          </div>
                        </div>
                        <span className={`cc-dx-result-pill ${badgeClass}`}>{resultLabel}</span>
                      </article>
                    );
                  })
                )}
              </div>
            </section>

            <section className="cc-dx-panel" aria-label="Events and Daily Missions">
              <div className="cc-dx-panel-head">
                <div className="cc-dx-panel-title">
                  <Flag size={20} className="is-orange" aria-hidden="true" />
                  <h2>
                    Events &amp; Daily <span>Missions</span>
                  </h2>
                </div>
                <Link to="/events" className="cc-dx-link">
                  All Events <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              <div className="cc-dx-combo-grid">
                <div ref={checkInCardRef} className={`cc-dx-checkin-card ${isCheckInReady ? 'is-ready' : ''}`}>
                  <div className="cc-dx-combo-left">
                    <span className="cc-dx-combo-icon is-purple">
                      <CalendarDays size={20} aria-hidden="true" />
                    </span>
                    <div className="cc-dx-combo-copy">
                      <strong>Daily Check-in</strong>
                      <p>
                        {!isLoggedIn
                          ? 'Log in to claim your 30 coins daily reward.'
                          : !dash
                          ? error
                            ? 'Unavailable right now.'
                            : 'Checking reward status...'
                          : isCheckInReady
                          ? 'Claim your 30 coins daily reward.'
                          : 'Reward claimed. Come back later!'}
                      </p>
                      {checkInError && (
                        <span className="cc-dx-checkin-err" role="alert">
                          {checkInError}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="cc-dx-checkin-action">
                    {!isLoggedIn ? (
                      <button className="cc-dx-btn-orange-sm" type="button" onClick={promptLoginRequired}>
                        Claim 30 Coins
                      </button>
                    ) : isCheckInReady ? (
                      <button
                        ref={checkInBtnRef}
                        className="cc-dx-btn-orange-sm"
                        type="button"
                        disabled={claiming}
                        onClick={handleCheckIn}
                      >
                        {claiming ? 'Claiming...' : 'Claim 30 Coins'}
                      </button>
                    ) : (
                      dash &&
                      countdownSeconds > 0 && (
                        <span className="cc-dx-timer-pill">Next: {formatCountdown(countdownSeconds)}</span>
                      )
                    )}
                  </div>
                </div>

                <Link to="/events" className="cc-dx-event-card">
                  <div className="cc-dx-combo-left">
                    <span className="cc-dx-combo-icon is-orange">
                      <Flame size={20} fill="#FF7900" aria-hidden="true" />
                    </span>
                    <div className="cc-dx-combo-copy">
                      <div className="cc-dx-event-title-row">
                        <strong>{activeEvent?.title || 'Weekly Events'}</strong>
                        {activeEvent && (
                          <span className={`cc-dx-event-tag ${activeEvent.userRegistered ? 'is-reg' : ''}`}>
                            {activeEvent.userRegistered ? 'Registered' : 'Open'}
                          </span>
                        )}
                      </div>
                      <p>
                        {!eventsLoaded
                          ? 'Loading events...'
                          : activeEvent
                          ? `${eventStatus} • Entry: ${activeEvent.entryFee || 20} Coins • Slots: ${
                              activeEvent.maxParticipants || 10
                            }`
                          : 'No upcoming events scheduled.'}
                      </p>
                    </div>
                  </div>
                  <span className="cc-dx-link is-compact">
                    View Events <ArrowRight size={13} aria-hidden="true" />
                  </span>
                </Link>
              </div>

              <div className="cc-dx-missions">
                {missions.map((m) => {
                  const Icon = m.icon;
                  const statusLabel = m.done ? m.doneLabel : m.pendingLabel;
                  const statusClass = m.done
                    ? 'is-done'
                    : statusLabel === 'Ready'
                    ? 'is-ready'
                    : 'is-pending';
                  return (
                    <div key={m.id} className={`cc-dx-mission-row ${m.done ? 'is-done' : ''}`}>
                      <div className="cc-dx-mission-left">
                        <span className={`cc-dx-mission-icon is-${m.color}`}>
                          {m.isGlyph ? <Icon size={18} /> : <Icon size={17} strokeWidth={2.2} aria-hidden="true" />}
                        </span>
                        <span className="cc-dx-mission-name">{m.name}</span>
                        <span className="cc-dx-mission-reward">{m.reward}</span>
                      </div>

                      <div className="cc-dx-mission-right">
                        <div className="cc-dx-mission-track">
                          <div className="cc-dx-mission-fill" style={{ width: m.done ? '100%' : '0%' }} />
                        </div>
                        <span className="cc-dx-mission-count">{m.done ? '1/1' : '0/1'}</span>
                        <span className={`cc-dx-mission-badge ${statusClass}`}>{statusLabel}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 6. Leaderboard Preview Bar */}
          <section className="cc-dx-lb-bar" aria-label="Leaderboard">
            <div className="cc-dx-lb-left">
              <span className="cc-dx-lb-badge">
                <MiniTrophyGlyph size={30} />
              </span>
              <div>
                <h2>
                  Leader<span>board</span>
                </h2>
                <p>
                  Current Rank: <strong>{rankText}</strong>
                  {dash?.totalUsers != null && (
                    <span> of {dash.totalUsers.toLocaleString()} players</span>
                  )}
                </p>
              </div>
            </div>
            <Link to="/leaderboard" className="cc-dx-btn-orange-lg">
              View Full Leaderboard <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </section>
        </PageContainer>
      </main>

      {/* Bottom Pastel Corner Waves */}
      <div className="cc-dx-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path
            d="M0 40 C190 95, 380 12, 620 74 C900 125, 1180 42, 1440 24 L1440 120 L0 120 Z"
            fill="url(#dxBgBot)"
          />
          <defs>
            <linearGradient id="dxBgBot" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#dfcaff" stopOpacity="0.62" />
              <stop offset="50%" stopColor="#f8f5ff" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#ffd7ad" stopOpacity="0.62" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {coinFx && (
        <CoinRewardBurst
          key={coinFx.id}
          sourceRect={coinFx.sourceRect}
          targetRect={coinFx.targetRect}
          onFirstArrive={handleFirstCoinArrive}
          onComplete={handleCoinFxComplete}
        />
      )}
    </div>
  );
}
