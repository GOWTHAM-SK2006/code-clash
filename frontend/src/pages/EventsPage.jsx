import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { promptLoginRequired } from '../components/GlobalOverlays';

function formatTime(seconds) {
  if (seconds <= 0) return '00:00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => (v < 10 ? '0' + v : String(v))).join(':');
}

export default function EventsPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [events, setEvents] = useState(() => api.peekCache('/events') || []);
  const [loading, setLoading] = useState(() => !api.peekCache('/events'));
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

  return (
    <div>
      <Navbar activePage="events" />

      <main className="page-content">
        <PageContainer>
          <div className="page-header mb-8">
            <h1 className="cc-ref-title">
              🔥 Weekly <span>Events &amp; Tournaments</span>
            </h1>
            <p className="cc-ref-subtitle">
              Bid coins to enter exclusive coding championships and win big rewards.
            </p>
            <div className="cc-ref-accent-bar"></div>
          </div>

          {loading ? (
            <div className="loading-spinner"></div>
          ) : events.length === 0 ? (
            <div className="no-events text-center py-12">
              <div className="cc-events-empty-icon" aria-hidden="true">🏆</div>
              <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No events scheduled
              </h2>
              <p style={{ color: 'var(--text-muted)' }}>Check back later for new coding challenges.</p>
            </div>
          ) : (
            <div className="events-grid">
              {events.map((event) => {
                const occupancy = event.currentParticipants || 0;
                const max = event.maxParticipants || 10;
                const progress = Math.min(100, Math.round((occupancy / max) * 100));

                let badgeClass = 'badge-ended';
                let badgeText = 'Ended';
                let timerLabel = '';
                let timerValue = 0;
                let btnText = 'View Standings';
                let btnClass = 'btn-secondary';

                if (event.phase === 'NOT_STARTED') {
                  badgeClass = 'badge-upcoming';
                  badgeText = 'Upcoming';
                  timerLabel = 'Starts in';
                  timerValue = Math.max(0, (event.secondsUntilBidding || 0) - tick);
                  btnText = 'View Details';
                } else if (event.phase === 'BIDDING_LIVE') {
                  badgeClass = 'badge-live';
                  badgeText = 'Live Now';
                  timerLabel = 'Bidding ends';
                  timerValue = Math.max(0, (event.secondsRemainingBidding || 0) - tick);
                  btnText = 'Join Bidding';
                  btnClass = 'btn-primary';
                } else if (event.phase === 'BIDDING_ENDED') {
                  badgeClass = 'badge-upcoming';
                  badgeText = 'Selection';
                  timerLabel = 'Contest starts';
                  timerValue = Math.max(0, Math.floor((new Date(event.contestStart).getTime() - Date.now()) / 1000));
                  btnText = 'View Results';
                } else if (event.phase === 'CONTEST_LIVE') {
                  badgeClass = 'badge-live';
                  badgeText = 'Contest Live';
                  timerLabel = 'Ends in';
                  const contestEnd = new Date(event.contestStart).getTime() + event.contestDuration * 60 * 1000;
                  timerValue = Math.max(0, Math.floor((contestEnd - Date.now()) / 1000));
                  btnText = 'Enter Arena';
                  btnClass = 'btn-primary';
                }

                return (
                  <div key={event.id} className={`event-card ${event.phase?.includes('LIVE') ? 'live' : ''}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <span className={`status-badge ${badgeClass}`}>{badgeText}</span>
                      <div style={{ fontSize: '1.25rem', opacity: 0.8 }}>⚡</div>
                    </div>

                    <div className="event-title">{event.title}</div>

                    <div className="event-meta">
                      <div className="meta-row">
                        <span>Entry Fee</span>
                        <span className="meta-value">🪙 {event.entryFee}</span>
                      </div>
                      <div className="meta-row">
                        <span>Max Slots</span>
                        <span className="meta-value">👥 {event.maxParticipants}</span>
                      </div>
                    </div>

                    <div className="progress-container">
                      <div className="progress-label">
                        <span>Occupancy</span>
                        <span>
                          {occupancy}/{max}
                        </span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${progress}%` }}></div>
                      </div>
                    </div>

                    {timerValue > 0 && (
                      <div className="countdown-wrap">
                        <span className="countdown-time">{formatTime(timerValue)}</span>
                        <span className="countdown-label">{timerLabel}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      className={`btn ${btnClass} btn-join`}
                      onClick={() => navigateToEvent(event.id, event.phase)}
                    >
                      {btnText}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </PageContainer>
      </main>
    </div>
  );
}

