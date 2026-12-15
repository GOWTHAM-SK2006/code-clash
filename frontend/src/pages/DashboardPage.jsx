import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { promptLoginRequired } from '../components/GlobalOverlays';

export default function DashboardPage() {
  const { user, isLoggedIn, updateUser } = useAuth();
  const [dash, setDash] = useState(() => (isLoggedIn ? api.peekCache('/users/dashboard') : null));
  const [events, setEvents] = useState(() => api.peekCache('/events') || []);
  const [eventsLoaded, setEventsLoaded] = useState(() => Boolean(api.peekCache('/events')));
  const [loading, setLoading] = useState(() => (isLoggedIn ? !api.peekCache('/users/dashboard') : false));
  const [error, setError] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(0);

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

  const handleCheckIn = async () => {
    if (!isLoggedIn) {
      promptLoginRequired();
      return;
    }
    setClaiming(true);
    try {
      await api.checkIn();
      setDash((prev) =>
        prev
          ? {
              ...prev,
              totalCoins: (prev.totalCoins || 0) + 30,
              checkInTimer: '12:00:00',
            }
          : prev
      );
      setCountdownSeconds(12 * 3600);
    } catch (err) {
      alert(err.message);
    } finally {
      setClaiming(false);
    }
  };

  const displayName = !isLoggedIn
    ? 'Guest Explorer'
    : dash?.displayName || dash?.username || user?.displayName || user?.username || '...';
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
      icon: '🪙',
      name: 'Daily Check-in',
      reward: '+30 Coins',
      done: dash ? dash.checkInTimer !== 'READY' : false,
      doneLabel: 'Done',
      pendingLabel: 'Ready',
    },
    {
      id: 'missionBattle',
      icon: '⚔️',
      name: 'Arena Contender',
      reward: '+50 XP',
      done: (dash?.totalBattles || 0) >= 1,
      doneLabel: 'Done',
      pendingLabel: 'Pending',
    },
    {
      id: 'missionProblem',
      icon: '💻',
      name: 'Algorithm Solver',
      reward: '+100 XP',
      done: (dash?.problemsSolved || 0) >= 1,
      doneLabel: 'Done',
      pendingLabel: 'Pending',
    },
    {
      id: 'missionSquad',
      icon: '👥',
      name: 'Squad Network',
      reward: '+20 XP',
      done: (dash?.friendsCount || 0) >= 1,
      doneLabel: 'Done',
      pendingLabel: 'Pending',
    },
  ];

  return (
    <div className="dashboard-page">
      <Navbar activePage="dashboard" />

      <main className="page-content cc-dash-main">
        <PageContainer>
          {!isLoggedIn && (
            <div className="cc-public-banner" role="region" aria-label="Public Preview">
              <div>
                <strong>Public Dashboard Preview</strong> — Log in or create an account to track your coins, XP,
                battles, and daily missions.
              </div>
              <div className="cc-public-banner-actions">
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Log In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Sign Up
                </Link>
              </div>
            </div>
          )}

          {error && isLoggedIn && (
            <div className="cc-dash-error" role="alert">
              <span>{error}</span>
              <button className="btn btn-sm btn-primary" type="button" onClick={loadDashboard}>
                Retry
              </button>
            </div>
          )}

          {/* 1. Player Profile + Overview Stats Row */}
          <section className="cc-dash-section cc-top-hero-row" aria-label="Player Overview">
            <div className="cc-player-identity">
              <div className="cc-player-avatar-ring">
                {(dash?.avatarUrl || user?.avatarUrl) ? (
                  <img src={dash?.avatarUrl || user?.avatarUrl} alt={displayName} className="cc-avatar-img" />
                ) : (
                  <span>{avatarInitial}</span>
                )}
              </div>
              <div className="cc-player-meta">
                <span className="cc-welcome-label">Welcome back,</span>
                <h1 className="cc-player-name">{displayName}</h1>
                <span className="cc-level-pill cc-level-pill-sm">LVL {level}</span>
              </div>
            </div>

            <div className="cc-overview-grid">
              <div className="cc-stat-card cc-stat-coins">
                <div className="cc-stat-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFC107" strokeWidth="2.2" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" fill="rgba(255,193,7,0.16)" />
                    <circle cx="12" cy="12" r="4.5" />
                  </svg>
                </div>
                <div className="cc-stat-body">
                  <div className="cc-stat-value">{dash ? (dash.totalCoins ?? 0).toLocaleString() : '—'}</div>
                  <div className="cc-stat-label">Total Coins</div>
                </div>
              </div>
              <div className="cc-stat-card cc-stat-rank">
                <div className="cc-stat-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="#FFC107" aria-hidden="true">
                    <path d="M18 4h2a1 1 0 0 1 1 1v2a4 4 0 0 1-3.3 3.94A6 6 0 0 1 13 15.92V19h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-3.08A6 6 0 0 1 6.3 10.94 4 4 0 0 1 3 7V5a1 1 0 0 1 1-1h2V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1zM5 6v1a2 2 0 0 0 1.4 1.9A6 6 0 0 1 6 7V6H5zm14 0h-1v1a6 6 0 0 1-.4 1.9A2 2 0 0 0 19 7V6z" />
                  </svg>
                </div>
                <div className="cc-stat-body">
                  <div className="cc-stat-value">{rankText}</div>
                  <div className="cc-stat-label">Current Rank</div>
                </div>
              </div>
              <div className="cc-stat-card cc-stat-xp">
                <div className="cc-stat-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="#FF9800" aria-hidden="true">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                  </svg>
                </div>
                <div className="cc-stat-body">
                  <div className="cc-stat-value">{dash ? (dash.totalXp ?? 0).toLocaleString() : '—'}</div>
                  <div className="cc-stat-label">Total XP</div>
                </div>
              </div>
              <div className="cc-stat-card cc-stat-level">
                <div className="cc-stat-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="#FACC15" aria-hidden="true">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </div>
                <div className="cc-stat-body">
                  <div className="cc-stat-value">{dash ? level.toLocaleString() : '—'}</div>
                  <div className="cc-stat-label">Player Level</div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Player Progression (Single Horizontal Bar) */}
          <section className="cc-dash-section" aria-label="Player Progression">
            <div className="cc-progression-card">
              <div className="cc-progression-left">
                <span className="cc-prog-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="#FF8C32" aria-hidden="true">
                    <rect x="3" y="13" width="4" height="8" rx="1" />
                    <rect x="10" y="9" width="4" height="12" rx="1" />
                    <rect x="17" y="4" width="4" height="17" rx="1" />
                  </svg>
                </span>
                <div>
                  <h2 className="cc-card-title">Player Progression</h2>
                  <p className="cc-card-sub">Earn XP from problems and arena battles</p>
                </div>
              </div>

              <div className="cc-progression-center">
                <span className="cc-level-pill">LVL {level}</span>
                <div className="cc-progress-track">
                  <div className="cc-progress-fill" style={{ width: `${xpPercent}%` }}></div>
                </div>
              </div>

              <div className="cc-xp-readout">
                <span className="cc-xp-current">{currentXp} XP</span>
                <span className="cc-xp-sep">/</span>
                <span className="cc-xp-target">{nextXp} XP</span>
                <span className="cc-xp-needed">
                  ({xpNeeded} XP to Level {level + 1})
                </span>
              </div>
            </div>
          </section>

          {/* 3. Battle Arena (4 Color-Themed Centered Cards) */}
          <section className="cc-dash-section" aria-label="Battle Arena">
            <div className="cc-section-head">
              <h2>⚔️ Battle Arena</h2>
              <span className="cc-section-hint">Choose a mode to deploy</span>
            </div>
            <div className="cc-arena-grid">
              <Link to="/battle" className="cc-arena-card cc-arena-orange">
                <div className="cc-arena-icon">⚔️</div>
                <h3>1v1 Battle</h3>
                <p>Head-to-head real-time coding duel.</p>
                <span className="cc-arena-btn cc-btn-orange">Play 1v1 →</span>
              </Link>

              <Link to="/battle?mode=2v2" className="cc-arena-card cc-arena-purple">
                <div className="cc-arena-icon">👥</div>
                <h3>2v2 Team Battle</h3>
                <p>Team up with a partner against a rival duo.</p>
                <span className="cc-arena-btn cc-btn-purple">Play 2v2 →</span>
              </Link>

              <div className="cc-arena-card cc-arena-blue cc-arena-upcoming" aria-disabled="true">
                <span className="cc-arena-upcoming-badge">Upcoming</span>
                <div className="cc-arena-icon">🎯</div>
                <h3>Custom Match</h3>
                <p>Host a private lobby or challenge friends.</p>
                <span className="cc-arena-btn cc-btn-blue cc-btn-upcoming">Coming Soon</span>
              </div>

              <div className="cc-arena-card cc-arena-green cc-arena-upcoming" aria-disabled="true">
                <span className="cc-arena-upcoming-badge">Upcoming</span>
                <div className="cc-arena-icon">&lt;/&gt;</div>
                <h3>Error Battle</h3>
                <p>Find and fix broken code against the clock.</p>
                <span className="cc-arena-btn cc-btn-green cc-btn-upcoming">Coming Soon</span>
              </div>
            </div>
          </section>

          {/* 4. Recent Battles & 5. Events and Daily Missions */}
          <div className="cc-two-col cc-dash-section">
            <section className="cc-panel" aria-label="Recent Battles">
              <div className="cc-section-head">
                <h2>🕒 Recent Battles</h2>
                <span className="cc-section-hint">Latest 3 matches</span>
              </div>
              <div className="cc-recent-list">
                {!isLoggedIn ? (
                  <div className="cc-state-box">
                    <span>Log in to view your personal battle history.</span>
                    <button type="button" className="btn btn-primary btn-sm" onClick={promptLoginRequired}>
                      Log In to View
                    </button>
                  </div>
                ) : loading && !dash ? (
                  <div className="cc-state-box">Loading recent battles...</div>
                ) : error && !dash ? (
                  <div className="cc-state-box">Could not load recent battles.</div>
                ) : recentBattles.length === 0 ? (
                  <div className="cc-state-box">
                    <span>No battles fought yet.</span>
                    <Link to="/battle" className="btn btn-primary btn-sm">
                      Start First Battle
                    </Link>
                  </div>
                ) : (
                  recentBattles.map((b, idx) => {
                    const isWin = b.result === 'WON';
                    const isDraw = b.result === 'DRAW';
                    const isCancel = b.result === 'CANCELLED';
                    const badgeClass = isWin
                      ? 'cc-res-won'
                      : isDraw
                      ? 'cc-res-draw'
                      : isCancel
                      ? 'cc-res-cancel'
                      : 'cc-res-lost';
                    const resultLabel = isWin
                      ? 'VICTORY'
                      : isDraw
                      ? 'DRAW'
                      : isCancel
                      ? 'CANCELLED'
                      : b.result === 'IN_PROGRESS'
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

                    const itemTheme = isWin
                      ? 'cc-battle-won'
                      : isDraw
                      ? 'cc-battle-draw'
                      : isCancel
                      ? 'cc-battle-cancel'
                      : 'cc-battle-lost';

                    return (
                      <div
                        key={b.id || idx}
                        className={`cc-battle-item ${itemTheme}`}
                        style={{ animationDelay: `${idx * 70}ms` }}
                      >
                        <div className="cc-battle-left">
                          <span className="cc-battle-mode">{(b.mode || '1v1').toUpperCase()}</span>
                          <div className="cc-battle-meta">
                            <div className="cc-battle-opp">vs. {b.opponentName || 'Opponent'}</div>
                            <div className="cc-battle-date">{dateStr}</div>
                          </div>
                        </div>
                        <span className={`cc-battle-badge ${badgeClass}`}>{resultLabel}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            <section className="cc-panel" aria-label="Events and Daily Missions">
              <div className="cc-section-head">
                <h2>🚩 Events &amp; Daily Missions</h2>
                <Link to="/events" className="cc-text-link">
                  All Events →
                </Link>
              </div>

              <div className="cc-combo-top">
                <div className={`cc-checkin-box ${isCheckInReady ? 'cc-checkin-ready' : ''}`}>
                  <div className="cc-checkin-head">
                    <span className="cc-combo-icon">📅</span>
                    <div className="cc-checkin-copy">
                      <div className="cc-combo-label">Daily Check-in</div>
                      <p className="cc-combo-sub">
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
                    </div>
                  </div>
                  <div className="cc-checkin-action">
                    {!isLoggedIn ? (
                      <button className="btn btn-primary btn-sm" type="button" onClick={promptLoginRequired}>
                        Claim 30 Coins
                      </button>
                    ) : isCheckInReady ? (
                      <button
                        className="btn btn-primary btn-sm"
                        type="button"
                        disabled={claiming}
                        onClick={handleCheckIn}
                      >
                        {claiming ? 'Claiming...' : 'Claim 30 Coins'}
                      </button>
                    ) : (
                      dash &&
                      countdownSeconds > 0 && (
                        <span className="cc-timer-pill">Next : {formatCountdown(countdownSeconds)}</span>
                      )
                    )}
                  </div>
                </div>

                <Link to="/events" className="cc-event-box">
                  <div className="cc-event-head">
                    <span className="cc-combo-icon">🔥</span>
                    <div>
                      <div className="cc-event-top">
                        <span className="cc-combo-label">{activeEvent?.title || 'Weekly Events'}</span>
                        {activeEvent && (
                          <span
                            className={`cc-arena-tag ${
                              activeEvent.userRegistered ? 'cc-tag-orange' : 'cc-tag-neutral'
                            }`}
                          >
                            {activeEvent.userRegistered ? 'Registered' : 'Open'}
                          </span>
                        )}
                      </div>
                      <p className="cc-combo-sub">
                        {!eventsLoaded
                          ? 'Loading events...'
                          : activeEvent
                          ? `${eventStatus} • Entry: ${activeEvent.entryFee || 20} 🪙 • Slots: ${
                              activeEvent.maxParticipants || 10
                            }`
                          : 'No upcoming events scheduled.'}
                      </p>
                    </div>
                  </div>
                  <span className="cc-text-link">View Events →</span>
                </Link>
              </div>

              <div className="cc-missions-list">
                {missions.map((m) => (
                  <div key={m.id} className={`cc-mission-row ${m.done ? 'cc-mission-done' : ''}`}>
                    <div className="cc-mission-info">
                      <span className="cc-mission-icon">{m.icon}</span>
                      <span className="cc-mission-name">{m.name}</span>
                      <span className="cc-mission-reward">{m.reward}</span>
                    </div>
                    <div className="cc-mission-progress">
                      <div className="cc-mission-bar">
                        <div className="cc-mission-fill" style={{ width: m.done ? '100%' : '0%' }}></div>
                      </div>
                      <span className="cc-mission-count">{m.done ? '1/1' : '0/1'}</span>
                      <span className={`cc-mission-badge ${m.done ? 'mission-badge-complete' : ''}`}>
                        {m.done ? m.doneLabel : m.pendingLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* 6. Leaderboard */}
          <section className="cc-leaderboard-bar" aria-label="Leaderboard">
            <div className="cc-lb-left">
              <span className="cc-lb-icon">🏆</span>
              <div>
                <h2 className="cc-card-title">Leaderboard</h2>
                <p className="cc-card-sub">
                  Current Rank: <strong>{rankText}</strong>{' '}
                  {dash?.totalUsers != null && <span>of {dash.totalUsers.toLocaleString()} players</span>}
                </p>
              </div>
            </div>
            <Link to="/leaderboard" className="btn btn-primary btn-sm">
              View Full Leaderboard →
            </Link>
          </section>
        </PageContainer>
      </main>
    </div>
  );
}
