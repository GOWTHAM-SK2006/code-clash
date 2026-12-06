import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';

function formatTime(seconds) {
  if (seconds <= 0) return '00:00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => (v < 10 ? '0' + v : String(v))).join(':');
}

export default function ContestPage() {
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId');
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [inProblemView, setInProblemView] = useState(false);
  const [problems, setProblems] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loadingProblems, setLoadingProblems] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [disqualified, setDisqualified] = useState(false);
  const [contestLocked, setContestLocked] = useState(false);

  useEffect(() => {
    if (!eventId) navigate('/events', { replace: true });
  }, [eventId, navigate]);

  const fetchStatus = useCallback(async () => {
    if (!eventId) return;
    try {
      const ev = await api.request(`/events/${eventId}`);
      setData(ev);
      if (ev.userDisqualified) {
        setDisqualified(true);
        setContestLocked(false);
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        return;
      }
      if (ev.phase === 'CONTEST_LIVE' && !sessionStorage.getItem('cc_agreement_accepted')) {
        setAgreementOpen(true);
      } else if (ev.phase === 'CONTEST_LIVE' && !contestLocked) {
        setContestLocked(true);
      }
    } catch (e) {
      console.error('Failed to fetch contest status:', e);
    }
  }, [eventId, contestLocked]);

  useEffect(() => {
    fetchStatus();
    const poll = setInterval(fetchStatus, 5000);
    return () => clearInterval(poll);
  }, [fetchStatus]);

  useEffect(() => {
    if (!contestLocked || disqualified || !eventId) return;

    const disqualifyMe = async () => {
      setDisqualified(true);
      setContestLocked(false);
      try {
        await api.request(`/events/${eventId}/disqualify`, { method: 'POST' });
      } catch {}
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };

    const handleBreach = () => {
      if (!document.fullscreenElement || document.visibilityState === 'hidden' || !document.hasFocus()) {
        disqualifyMe();
      }
    };

    document.addEventListener('fullscreenchange', handleBreach);
    document.addEventListener('visibilitychange', handleBreach);
    window.addEventListener('blur', handleBreach);
    return () => {
      document.removeEventListener('fullscreenchange', handleBreach);
      document.removeEventListener('visibilitychange', handleBreach);
      window.removeEventListener('blur', handleBreach);
    };
  }, [contestLocked, disqualified, eventId]);

  const handleAcceptAgreement = async () => {
    try {
      await document.documentElement.requestFullscreen();
      sessionStorage.setItem('cc_agreement_accepted', 'true');
      setAgreementOpen(false);
      setContestLocked(true);
    } catch {
      alert('Full-screen access is required to participate in the contest. Please grant permission.');
    }
  };

  const handleEnterArena = async () => {
    setInProblemView(true);
    setLoadingProblems(true);
    try {
      const ev = await api.request(`/events/${eventId}`);
      const ids = (ev.problemIds || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (ids.length > 0) {
        const [probs, subs] = await Promise.all([
          Promise.all(ids.map((id) => api.getProblem(id))),
          api.getSubmissions().catch(() => []),
        ]);
        setProblems(probs);
        setSubmissions(Array.isArray(subs) ? subs : []);
      } else {
        setProblems([]);
      }
    } catch (e) {
      console.error('loadProblems failed:', e);
    } finally {
      setLoadingProblems(false);
    }
  };

  let timerText = '00:00:00';
  let timerLabel = 'Contest Status';
  if (data?.phase === 'BIDDING_ENDED') {
    timerLabel = 'Arena Opens In';
    timerText = formatTime(Math.max(0, Math.floor((new Date(data.contestStart).getTime() - Date.now()) / 1000)));
  } else if (data?.phase === 'CONTEST_LIVE') {
    timerLabel = 'Contest Ends In';
    const end = new Date(data.contestStart).getTime() + data.contestDuration * 60 * 1000;
    timerText = formatTime(Math.max(0, Math.floor((end - Date.now()) / 1000)));
  }

  return (
    <div className={contestLocked ? 'contest-locked' : ''}>
      <Navbar activePage="events" />

      <main className="page-content">
        <div className="container" style={{ maxWidth: '900px' }}>
          {!inProblemView ? (
            <div className="card p-8 space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h1 className="text-3xl font-black text-white">{data?.title || 'Loading Contest...'}</h1>
                  <p className="text-sm text-gray-400">
                    Phase: {data?.phase ? data.phase.replace(/_/g, ' ') : '...'}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs uppercase text-gray-400">{timerLabel}</div>
                  <div className="text-3xl font-mono font-extrabold text-[#FF6B00]">{timerText}</div>
                </div>
              </div>

              {data && (
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  {data.phase === 'NOT_STARTED' || data.phase === 'BIDDING_LIVE' ? (
                    <p className="text-[#FF6B00] font-bold">
                      Selection Pending — Eligibility will be decided after bidding ends.
                    </p>
                  ) : !data.userSelected && data.phase !== 'CONTEST_ENDED' ? (
                    <p className="text-red-400 font-bold">
                      Access Denied — You were not selected for this arena (Top {data.maxParticipants} only).
                    </p>
                  ) : (
                    <p className="text-green-400 font-bold">
                      Clearance Granted — You are verified for this battle session.
                    </p>
                  )}
                </div>
              )}

              {(data?.phase === 'CONTEST_LIVE' || data?.phase === 'CONTEST_ENDED') && data?.userSelected && (
                <button type="button" className="btn btn-primary btn-lg w-full" onClick={handleEnterArena}>
                  {data.phase === 'CONTEST_ENDED' ? 'View Battle Record' : 'Enter Contest Arena →'}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black text-white">{data?.title} — Problems</h2>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInProblemView(false)}>
                  ← Back to Lobby
                </button>
              </div>

              {loadingProblems ? (
                <div className="loading-spinner"></div>
              ) : problems.length === 0 ? (
                <div className="card p-12 text-center text-gray-400">
                  No battle objectives have been assigned yet.
                </div>
              ) : (
                problems.map((prob, idx) => {
                  const solved = submissions.some((s) => s.problemId === prob.id && s.status === 'ACCEPTED');
                  return (
                    <div
                      key={prob.id}
                      className="problem-item card p-5 flex items-center justify-between cursor-pointer hover:border-[#FF6B00]"
                      onClick={() => navigate(`/contest-problem?id=${prob.id}&eventId=${eventId}`)}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center font-black text-gray-400">
                          {idx + 1}
                        </div>
                        <div>
                          <div className="font-bold text-white">{prob.title}</div>
                          <span className={`badge badge-${(prob.difficulty || 'easy').toLowerCase()}`}>
                            {prob.difficulty}
                          </span>
                        </div>
                      </div>
                      <span style={{ color: solved ? '#4ade80' : 'var(--accent)', fontWeight: 900 }}>
                        {solved ? '✓ SOLVED' : 'LAUNCH BATTLE →'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </main>

      {agreementOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.92)', zIndex: 10000 }}
        >
          <div className="card p-6 max-w-lg w-full">
            <h2 className="text-xl font-black text-white mb-3">Contest Proctoring Agreement</h2>
            <p className="text-gray-400 text-sm mb-4">
              Full-screen mode is required during the live contest. Leaving fullscreen or switching tabs will result in
              disqualification.
            </p>
            <button type="button" className="btn btn-primary w-full" onClick={handleAcceptAgreement}>
              Accept &amp; Enter Fullscreen
            </button>
          </div>
        </div>
      )}

      {disqualified && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.95)', zIndex: 10001 }}
        >
          <div className="card p-8 max-w-md w-full text-center border-red-500">
            <div className="text-5xl mb-3">🚫</div>
            <h2 className="text-2xl font-black text-red-500 mb-2">Disqualified</h2>
            <p className="text-gray-400 mb-6">You have been disqualified due to a proctoring rule violation.</p>
            <button type="button" className="btn btn-secondary w-full" onClick={() => navigate('/events')}>
              Return to Events
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

