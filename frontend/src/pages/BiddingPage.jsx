import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatTime(seconds) {
  if (seconds <= 0) return '00:00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => (v < 10 ? '0' + v : String(v))).join(':');
}

export default function BiddingPage() {
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId');
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  const [data, setData] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [rankNotif, setRankNotif] = useState('');
  const [bidding, setBidding] = useState(false);
  const lastRankRef = useRef(null);
  const targetTimeRef = useRef(null);

  useEffect(() => {
    if (!eventId) navigate('/events', { replace: true });
  }, [eventId, navigate]);

  const refresh = useCallback(async () => {
    if (!eventId) return;
    try {
      const ev = await api.request(`/events/${eventId}`);
      setData(ev);

      if (lastRankRef.current !== null && ev.userRank > 0 && ev.userRank < lastRankRef.current) {
        setRankNotif(`🔥 Moved to Rank #${ev.userRank}!`);
        setTimeout(() => setRankNotif(''), 4000);
      }
      lastRankRef.current = ev.userRank > 0 ? ev.userRank : null;

      if (ev.phase === 'NOT_STARTED') {
        targetTimeRef.current = Date.now() + (ev.secondsUntilBidding || 0) * 1000;
      } else if (ev.phase === 'BIDDING_LIVE') {
        targetTimeRef.current = Date.now() + (ev.secondsRemainingBidding || 0) * 1000;
      } else {
        targetTimeRef.current = null;
        setTimeLeft(0);
      }
    } catch (e) {
      console.error('Refresh failed:', e);
    }
  }, [eventId]);

  useEffect(() => {
    refresh();
    const poll = setInterval(refresh, 3000);
    const ticker = setInterval(() => {
      if (!targetTimeRef.current) return;
      const diff = Math.max(0, Math.floor((targetTimeRef.current - Date.now()) / 1000));
      setTimeLeft(diff);
      if (diff <= 0) refresh();
    }, 1000);
    return () => {
      clearInterval(poll);
      clearInterval(ticker);
    };
  }, [refresh]);

  const handlePlaceBid = async () => {
    if (!eventId) return;
    setBidding(true);
    try {
      await api.request(`/events/${eventId}/bid`, { method: 'POST' });
      if (user && data?.entryFee) {
        updateUser({ coins: Math.max(0, (user.coins || 0) - data.entryFee) });
      }
      await refresh();
    } catch (e) {
      alert(e.message);
    } finally {
      setBidding(false);
    }
  };

  const lb = data?.leaderboard || [];
  const timerLabel =
    data?.phase === 'NOT_STARTED' ? 'Bidding Starts In' : data?.phase === 'BIDDING_LIVE' ? 'Bidding Ends In' : 'Ended';

  return (
    <div>
      <Navbar activePage="events" />

      {rankNotif && <div className="rank-up-notif">{rankNotif}</div>}

      <main className="page-content">
        <div className="container" style={{ maxWidth: '1050px' }}>
          <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-black text-white">{data?.title || 'Loading Event...'}</h1>
              <span className={`status-badge ${data?.phase === 'BIDDING_LIVE' ? 'badge-live' : 'badge-upcoming'}`}>
                {data?.phase === 'BIDDING_LIVE'
                  ? '● Bidding LIVE'
                  : data?.phase === 'NOT_STARTED'
                  ? 'Upcoming'
                  : 'Bidding Ended'}
              </span>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase text-gray-400">{timerLabel}</div>
              <div className="text-3xl font-mono font-extrabold text-[#FF6B00]">{formatTime(timeLeft)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="card p-5">
              <div className="text-xs text-gray-400 uppercase">Your Total Bid</div>
              <div className="text-3xl font-black text-white mt-1">{(data?.userBid || 0).toLocaleString()} 🪙</div>
            </div>
            <div className="card p-5">
              <div className="text-xs text-gray-400 uppercase">Your Current Rank</div>
              <div className="text-3xl font-black text-[#FF6B00] mt-1">
                {data?.userRank > 0 ? `#${data.userRank}` : '# –'}
              </div>
            </div>
            <div className="card p-5">
              <div className="text-xs text-gray-400 uppercase">Max Qualifying Slots</div>
              <div className="text-3xl font-black text-white mt-1">{data?.maxParticipants || 10}</div>
            </div>
          </div>

          {data?.phase === 'BIDDING_LIVE' && (
            <div className="card p-6 mb-6 flex items-center justify-between flex-wrap gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">Increase Your Bid</h3>
                <p className="text-sm text-gray-400">
                  Top {data.maxParticipants} bidders qualify for the contest. Non-qualifiers are refunded.
                </p>
              </div>
              <button type="button" className="btn btn-primary btn-lg" disabled={bidding} onClick={handlePlaceBid}>
                {bidding ? 'Placing Bid...' : `Place Bid (+${data.entryFee || 100} 🪙)`}
              </button>
            </div>
          )}

          {data && data.phase !== 'NOT_STARTED' && data.phase !== 'BIDDING_LIVE' && (
            <div className="card p-8 text-center mb-6">
              {data.userSelected ? (
                <>
                  <div className="text-5xl mb-3">🏆</div>
                  <h2 className="text-2xl font-black text-white mb-2">Arena Access Granted</h2>
                  <p className="text-gray-400 mb-6">
                    Congratulations! You finished in the top {data.maxParticipants}.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() => navigate(`/contest?eventId=${eventId}`)}
                  >
                    ENTER CONTEST ARENA →
                  </button>
                </>
              ) : data.userBid > 0 ? (
                <>
                  <div className="text-5xl mb-3">📉</div>
                  <h2 className="text-2xl font-black text-[#FF6B00] mb-2">Not Selected</h2>
                  <p className="text-gray-400 mb-6">Your bid of {data.userBid} 🪙 has been returned to your wallet.</p>
                  <button type="button" className="btn btn-secondary" onClick={() => navigate('/events')}>
                    Return to Events
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-black text-white mb-2">Bidding Closed</h2>
                  <p className="text-gray-400 mb-6">This session has ended.</p>
                  <button type="button" className="btn btn-secondary" onClick={() => navigate('/events')}>
                    Browse Events
                  </button>
                </>
              )}
            </div>
          )}

          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Live Bidding Leaderboard</h3>
              <span className="text-xs text-gray-400">{lb.length} users active</span>
            </div>

            {lb.length === 0 ? (
              <div className="text-center py-8 text-gray-500">Waiting for bidders...</div>
            ) : (
              <div className="space-y-2">
                {lb.map((row, i) => {
                  const isMe = row.username === user?.username;
                  const isIn = i < (data?.maxParticipants || 10);
                  return (
                    <div
                      key={row.username || i}
                      className={`lb-row ${isMe ? 'me' : ''}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        background: isMe ? 'rgba(255,107,0,0.1)' : 'rgba(255,255,255,0.03)',
                        border: isMe ? '1px solid rgba(255,107,0,0.35)' : '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-[#FF6B00]">#{i + 1}</span>
                        <span className="font-semibold text-white">
                          {row.displayName || row.username}
                          {isIn && (
                            <span style={{ fontSize: '0.65rem', marginLeft: '0.5rem', color: 'var(--success)', fontWeight: 900 }}>
                              • IN
                            </span>
                          )}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-white">{(row.amount || 0).toLocaleString()} 🪙</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

