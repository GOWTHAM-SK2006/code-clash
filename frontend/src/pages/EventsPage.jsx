import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  Clock,
  Coins,
  History,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { promptLoginRequired } from '../components/GlobalOverlays';

const FILTER_TABS = [
  { key: 'all', label: 'All Events', icon: CalendarDays },
  { key: 'weekly', label: 'Weekly', icon: Zap },
  { key: 'tournaments', label: 'Tournaments', icon: Trophy },
  { key: 'upcoming', label: 'Upcoming', icon: Clock },
  { key: 'past', label: 'Past', icon: History },
];

function formatTime(seconds) {
  if (seconds <= 0) return '00:00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => (v < 10 ? '0' + v : String(v))).join(':');
}

function matchesTab(event, tabKey) {
  if (tabKey === 'all') return true;
  const title = String(event?.title || '').toLowerCase();
  const type = String(event?.type || '').toLowerCase();
  const phase = String(event?.phase || '');
  if (tabKey === 'weekly') {
    return type === 'weekly' || title.includes('weekly');
  }
  if (tabKey === 'tournaments') {
    return type === 'tournament' || title.includes('tournament') || title.includes('championship');
  }
  if (tabKey === 'upcoming') {
    return phase === 'NOT_STARTED' || phase === 'BIDDING_LIVE' || phase === 'BIDDING_ENDED';
  }
  if (tabKey === 'past') {
    return (
      phase === 'ENDED' ||
      phase === 'CONTEST_ENDED' ||
      phase === 'FINISHED' ||
      (!phase.includes('LIVE') && phase !== 'NOT_STARTED' && phase !== 'BIDDING_ENDED')
    );
  }
  return true;
}

export default function EventsPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [events, setEvents] = useState(() => api.peekCache('/events') || []);
  const [loading, setLoading] = useState(() => !api.peekCache('/events'));
  const [activeTab, setActiveTab] = useState('all');
  const [tick, setTick] = useState(0);

  const fetchEvents = useCallback(async () => {
    try {
      const data = await api.request('/events');
      setEvents(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to fetch events:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
    const poll = setInterval(fetchEvents, 20000);
    const ticker = setInterval(() => setTick((t) => t + 1), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(ticker);
    };
  }, [fetchEvents]);

  const filteredEvents = useMemo(
    () => events.filter((ev) => matchesTab(ev, activeTab)),
    [events, activeTab]
  );

  const navigateToEvent = (id, phase) => {
    if (!isLoggedIn) {
      promptLoginRequired();
      return;
    }
    if (phase === 'BIDDING_LIVE' || phase === 'NOT_STARTED') {
      navigate(`/bidding?eventId=${id}`);
    } else if (phase === 'CONTEST_LIVE' || phase === 'BIDDING_ENDED') {
      navigate(`/contest?eventId=${id}`);
    } else {
      navigate(`/contest?eventId=${id}&results=true`);
    }
  };

  const activeTabLabel = FILTER_TABS.find((t) => t.key === activeTab)?.label || 'All Events';

  return (
    <div className="cc-evx-page">
      {/* Decorative Pastel Top Wave */}
      <div className="cc-evx-wave-top" aria-hidden="true">
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path
            d="M0 100 C260 215, 560 65, 920 155 C1160 215, 1320 75, 1440 120 L1440 240 L0 240 Z"
            fill="url(#evxWaveTop)"
          />
          <defs>
            <linearGradient id="evxWaveTop" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#efe7ff" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#f8f4ff" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#ffe7cf" stopOpacity="0.88" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <Navbar activePage="events" />

      <main className="page-content cc-evx-main">
        <PageContainer className="cc-evx-container">
          {/* Hero Section */}
          <header className="cc-evx-hero">
            <div className="cc-evx-hero-left">
              <span className="cc-evx-pill">
                <CalendarDays size={15} aria-hidden="true" />
                <span>Events &amp; Tournaments</span>
              </span>

              <h1 className="cc-evx-title">
                Weekly Events <span>&amp; Tournaments</span>
              </h1>

              <p className="cc-evx-subtitle">
                Bid coins to enter exclusive coding championships and win big rewards.
              </p>

              <div className="cc-evx-accent-bar" />
            </div>

            <div className="cc-evx-hero-art">
              <img
                src="/images/events-hero-coder.png"
                alt="3D developer celebrating with a laptop, golden trophy on stacked books, calendar, and coding badge"
                className="cc-evx-hero-img"
              />
            </div>
          </header>

          {/* Filter Pill Tabs */}
          <div className="cc-evx-tabs" role="tablist" aria-label="Event filters">
            {FILTER_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  className={`cc-evx-tab ${activeTab === tab.key ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Events Grid OR Spacious Empty State Card */}
          {loading ? (
            <div className="cc-evx-empty-card">
              <div className="loading-spinner" />
              <p className="cc-evx-loading-text">Checking scheduled events...</p>
            </div>
          ) : filteredEvents.length === 0 ? (
            <section className="cc-evx-empty-card" aria-label="No events scheduled">
              <div className="cc-evx-empty-art">
                <img
                  src="/images/events-empty-calendar.png"
                  alt="3D purple and orange calendar with clock illustration"
                  className="cc-evx-empty-img"
                />
              </div>

              <h2>
                No Events <span>Scheduled</span>
              </h2>

              <p>
                {activeTab === 'all' || events.length === 0
                  ? 'There are no events or tournaments at the moment. Check back later for new coding challenges!'
                  : `There are no events matching "${activeTabLabel}" right now. Try switching to All Events or check back later.`}
              </p>

              <button
                type="button"
                className="cc-evx-notify-btn"
                disabled
                aria-disabled="true"
                title="Event announcement subscriptions are coming soon"
              >
                <Bell size={18} aria-hidden="true" />
                <span>Get Notified for New Events</span>
              </button>

              <small className="cc-evx-notify-note">
                Event alert subscriptions are coming soon — published events appear automatically in your notification bell.
              </small>
            </section>
          ) : (
            <section className="cc-evx-grid" aria-label="Scheduled events">
              {filteredEvents.map((event) => {
                const occupancy = event.currentParticipants || 0;
                const max = event.maxParticipants || 10;
                const progress = Math.min(100, Math.round((occupancy / max) * 100));

                let badgeClass = 'is-ended';
                let badgeText = 'Ended';
                let timerLabel = '';
                let timerValue = 0;
                let btnText = 'View Standings';
                let btnVariant = 'is-secondary';

                if (event.phase === 'NOT_STARTED') {
                  badgeClass = 'is-upcoming';
                  badgeText = 'Upcoming';
                  timerLabel = 'Starts in';
                  timerValue = Math.max(0, (event.secondsUntilBidding || 0) - tick);
                  btnText = 'View Details';
                } else if (event.phase === 'BIDDING_LIVE') {
                  badgeClass = 'is-live';
                  badgeText = 'Live Now';
                  timerLabel = 'Bidding ends';
                  timerValue = Math.max(0, (event.secondsRemainingBidding || 0) - tick);
                  btnText = 'Join Bidding';
                  btnVariant = 'is-primary';
                } else if (event.phase === 'BIDDING_ENDED') {
                  badgeClass = 'is-upcoming';
                  badgeText = 'Selection';
                  timerLabel = 'Contest starts';
                  timerValue = Math.max(
                    0,
                    Math.floor((new Date(event.contestStart).getTime() - Date.now()) / 1000)
                  );
                  btnText = 'View Results';
                } else if (event.phase === 'CONTEST_LIVE') {
                  badgeClass = 'is-live';
                  badgeText = 'Contest Live';
                  timerLabel = 'Ends in';
                  const contestEnd =
                    new Date(event.contestStart).getTime() + event.contestDuration * 60 * 1000;
                  timerValue = Math.max(0, Math.floor((contestEnd - Date.now()) / 1000));
                  btnText = 'Enter Arena';
                  btnVariant = 'is-primary';
                }

                return (
                  <article
                    key={event.id}
                    className={`cc-evx-card ${event.phase?.includes('LIVE') ? 'is-live' : ''}`}
                  >
                    <div className="cc-evx-card-top">
                      <span className={`cc-evx-badge ${badgeClass}`}>{badgeText}</span>
                      <Zap size={18} className="cc-evx-card-bolt" aria-hidden="true" />
                    </div>

                    <h3 className="cc-evx-card-title">{event.title}</h3>

                    <div className="cc-evx-meta">
                      <div className="cc-evx-meta-row">
                        <span>Entry Fee</span>
                        <strong>
                          <Coins size={15} aria-hidden="true" /> {event.entryFee}
                        </strong>
                      </div>
                      <div className="cc-evx-meta-row">
                        <span>Max Slots</span>
                        <strong>
                          <Users size={15} aria-hidden="true" /> {event.maxParticipants}
                        </strong>
                      </div>
                    </div>

                    <div className="cc-evx-progress">
                      <div className="cc-evx-progress-lbl">
                        <span>Occupancy</span>
                        <strong>
                          {occupancy}/{max}
                        </strong>
                      </div>
                      <div className="cc-evx-progress-track">
                        <div className="cc-evx-progress-fill" style={{ width: `${progress}%` }} />
                      </div>
                    </div>

                    {timerValue > 0 && (
                      <div className="cc-evx-timer">
                        <strong>{formatTime(timerValue)}</strong>
                        <span>{timerLabel}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      className={`cc-evx-action-btn ${btnVariant}`}
                      onClick={() => navigateToEvent(event.id, event.phase)}
                    >
                      {btnText}
                    </button>
                  </article>
                );
              })}
            </section>
          )}
        </PageContainer>
      </main>

      {/* Bottom Pastel Wave Accent */}
      <div className="cc-evx-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path
            d="M0 45 C260 115, 520 18, 820 78 C1100 130, 1280 42, 1440 24 L1440 120 L0 120 Z"
            fill="url(#evxWaveBot)"
          />
          <defs>
            <linearGradient id="evxWaveBot" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffd7ad" stopOpacity="0.62" />
              <stop offset="50%" stopColor="#e2d1ff" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#ffd1a3" stopOpacity="0.66" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}
