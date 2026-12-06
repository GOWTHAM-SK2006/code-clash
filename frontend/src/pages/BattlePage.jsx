import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { promptLoginRequired } from '../components/GlobalOverlays';

export default function BattlePage() {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const navigate = useNavigate();
  const { user, isLoggedIn, showSystemHUD } = useAuth();

  const [diffLocks, setDiffLocks] = useState({ Easy: true, Medium: true, Hard: true });
  const [phase, setPhase] = useState('lobby'); // lobby | waiting | matched
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [waitingText, setWaitingText] = useState('Searching for a matching player...');
  const [matchedData, setMatchedData] = useState(null);
  const [clashActive, setClashActive] = useState(false);
  const [matchRevealActive, setMatchRevealActive] = useState(false);

  const [noCoinsModal, setNoCoinsModal] = useState(null);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [pulseOverlay, setPulseOverlay] = useState(false);

  const searchIntervalRef = useRef(null);
  const rePingIntervalRef = useRef(null);

  useEffect(() => {
    if (!isLoggedIn) return;
    let mounted = true;
    (async () => {
      try {
        const active = await api.checkMyActiveBattle();
        if (mounted && active && active.status === 'matched') {
          navigate(`/battle-room?battleId=${active.battleId}`, { replace: true });
          return;
        }
        const settings = await api.getSettings();
        if (mounted && settings?.battle) {
          const b = settings.battle;
          setDiffLocks({
            Easy: b.easyEnabled ?? true,
            Medium: b.mediumEnabled ?? true,
            Hard: b.hardEnabled ?? true,
          });
        }
      } catch {}
    })();

    return () => {
      mounted = false;
      if (searchIntervalRef.current) {
        clearInterval(searchIntervalRef.current);
        api.cancelFindBattle().catch(() => {});
      }
      if (rePingIntervalRef.current) {
        clearInterval(rePingIntervalRef.current);
      }
    };
  }, [navigate, isLoggedIn]);

  const handleMatch = (data) => {
    if (searchIntervalRef.current) {
      clearInterval(searchIntervalRef.current);
      searchIntervalRef.current = null;
    }
    setMatchedData(data);
    setPhase('matched');
    setTimeout(() => {
      setClashActive(true);
      setTimeout(() => setMatchRevealActive(true), 300);
    }, 600);
    setTimeout(() => {
      navigate(`/battle-room?battleId=${data.battleId}`);
    }, 4500);
  };

  const findRandomBattle = async (difficulty) => {
    if (!isLoggedIn) {
      promptLoginRequired();
      return;
    }
    setSelectedDifficulty(difficulty);
    const costMap = { Easy: 15, Medium: 20, Hard: 30 };
    const cost = costMap[difficulty] || 15;

    try {
      const balance = await api.getCoinBalance();
      const coins = typeof balance === 'object' ? balance.coins ?? balance.balance ?? 0 : Number(balance);
      if (coins < cost) {
        setNoCoinsModal({ difficulty, cost, coins });
        return;
      }
    } catch {}

    if (mode === '2v2') {
      setInviteModalOpen(true);
      setFriendsLoading(true);
      try {
        const overview = await api.getFriendsOverview();
        setFriends(overview.friends || []);
      } catch {
        setFriends([]);
      } finally {
        setFriendsLoading(false);
      }
      return;
    }

    setPhase('waiting');
    setWaitingText(`Scanning for ${difficulty} opponents...`);

    try {
      const res = await api.findBattle(difficulty, mode === 'error' ? 'error' : undefined);
      if (res.status === 'matched') {
        handleMatch(res);
      } else {
        if (searchIntervalRef.current) clearInterval(searchIntervalRef.current);
        searchIntervalRef.current = setInterval(async () => {
          try {
            const active = await api.checkMyActiveBattle();
            if (active && active.status === 'matched') {
              handleMatch(active);
            }
          } catch {}
        }, 3000);
      }
    } catch (e) {
      setNoCoinsModal({ difficulty, cost, coins: 0, customMsg: e.message });
      cancelSearch();
    }
  };

  const cancelSearch = () => {
    if (searchIntervalRef.current) {
      clearInterval(searchIntervalRef.current);
      searchIntervalRef.current = null;
      api.cancelFindBattle().catch(() => {});
    }
    setSelectedDifficulty(null);
    setPhase('lobby');
  };

  const recruitFriend = async (friendId) => {
    const cleanup = () => {
      if (rePingIntervalRef.current) {
        clearInterval(rePingIntervalRef.current);
        rePingIntervalRef.current = null;
      }
      setPulseOverlay(false);
    };

    setPulseOverlay(true);

    const performPing = async () => {
      try {
        const res = await api.inviteTeamBattle(friendId, selectedDifficulty);
        if (res.error) {
          showSystemHUD(res.error, 'error');
          cleanup();
        }
      } catch (err) {
        showSystemHUD(err.message, 'error');
        cleanup();
      }
    };

    await performPing();
    rePingIntervalRef.current = setInterval(performPing, 10000);
  };

  const arenaTitle =
    mode === '2v2' ? '2 vs 2 Battle Arena' : mode === 'error' ? 'Error Battle Arena' : '1 vs 1 Battle Arena';

  const diffs = [
    { key: 'Easy', letter: 'E', coins: 15, color: '#00C853' },
    { key: 'Medium', letter: 'M', coins: 20, color: '#FFD600' },
    { key: 'Hard', letter: 'H', coins: 30, color: '#FF3D00' },
  ];

  return (
    <div>
      <Navbar activePage="battle" />

      <main className="page-content min-h-screen pt-24 pb-12">
        <PageContainer className="space-y-8">
          <div className="text-center space-y-4 mb-12">
            <div className="inline-block relative">
              <div className="absolute inset-0 bg-[#FF6B00]/20 blur-3xl rounded-full"></div>
              <span className="text-6xl relative z-10 block">{mode === 'error' ? '🐛' : '⚔️'}</span>
            </div>
            <h1 className="cc-ref-title">
              {mode === 'error' ? (
                <>
                  Error <span>Battle Arena</span>
                </>
              ) : mode === '2v2' ? (
                <>
                  2 vs 2 <span>Battle Arena</span>
                </>
              ) : (
                <>
                  1 vs 1 <span>Battle Arena</span>
                </>
              )}
            </h1>
            <p className="cc-ref-subtitle max-w-lg mx-auto">
              Enter the arena, outsmart your opponent, and claim your victory in a high-stakes coding duel.
            </p>
            <div className="cc-ref-accent-bar mx-auto"></div>
          </div>

          <div className="max-w-xl mx-auto">
            <div className="profile-card relative overflow-hidden p-8 md:p-12 shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B00]/5 to-transparent pointer-events-none"></div>

              {phase === 'lobby' && (
                <div className="relative z-10 space-y-8">
                  <div className="text-center space-y-2">
                    <h3 className="text-2xl font-black text-white">Choose Your Challenge</h3>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                      Select difficulty to find an opponent
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {diffs.map((d) => {
                      const enabled = diffLocks[d.key];
                      return (
                        <button
                          key={d.key}
                          type="button"
                          disabled={!enabled}
                          onClick={() => enabled && findRandomBattle(d.key)}
                          className={`battle-diff-card group p-6 rounded-2xl flex flex-col items-center gap-4 transition-all ${
                            enabled
                              ? 'hover:scale-105 active:scale-95'
                              : 'opacity-50 grayscale cursor-not-allowed pointer-events-none'
                          }`}
                        >
                          <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center"
                            style={{
                              backgroundColor: `${d.color}1a`,
                              color: d.color,
                              border: `1px solid ${d.color}33`,
                            }}
                          >
                            <span className="text-2xl font-black italic">{d.letter}</span>
                          </div>
                          <div className="text-center">
                            <h4 className="font-black text-white">
                              {d.key}
                              {!enabled && <span className="text-[9px] text-red-500 font-black ml-1">[LOCKED]</span>}
                            </h4>
                            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">
                              {d.coins} Coins
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-6 border-t border-white/5 text-center">
                    <p className="text-[10px] font-black text-gray-600 uppercase tracking-[0.3em] mb-4">Arena Rules</p>
                    <div className="flex justify-center gap-8 text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                      <span>
                        Winner: <span className="text-[#00C853]">2x Reward</span>
                      </span>
                      <span className="w-px h-3 bg-white/10 mt-0.5"></span>
                      <span>
                        Loser: <span className="text-[#FF3D00]">No Reward</span>
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {phase === 'waiting' && (
                <div className="relative z-10 py-8 text-center space-y-10">
                  <div className="radar-container relative w-32 h-32 mx-auto">
                    <div className="absolute inset-0 border-2 border-[#FF6B00]/20 rounded-full"></div>
                    <div className="absolute inset-4 border border-[#FF6B00]/10 rounded-full"></div>
                    <div className="absolute inset-0 bg-gradient-to-tr from-[#FF6B00]/40 to-transparent rounded-full opacity-40"></div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-[#FF6B00] rounded-full shadow-[0_0_20px_#FF6B00] animate-pulse"></div>
                    <div className="ping-wave w-full h-full border border-[#FF6B00]/40 rounded-full animate-ping opacity-20"></div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-2xl font-black text-white">Scanning for Opponent</h3>
                    <p className="text-xs font-bold text-[#FF6B00] uppercase tracking-[0.2em] animate-pulse">
                      {waitingText}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={cancelSearch}
                    className="px-8 py-3 rounded-full bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                  >
                    Cancel Search
                  </button>
                </div>
              )}

              {phase === 'matched' && (
                <div className="relative z-10 py-4 text-center overflow-visible">
                  <div className="clash-stage" style={clashActive ? { animation: 'impact-shake 0.3s ease-out' } : undefined}>
                    <div className={`lightning-container ${clashActive ? 'active' : ''}`}>
                      <svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="none">
                        <path
                          d="M150,100 L180,80 L170,110 L200,90 L190,130 L220,110"
                          stroke="#00D1FF"
                          strokeWidth="3"
                          fill="none"
                          className="lightning-path"
                        />
                        <path
                          d="M250,100 L220,120 L230,90 L200,110 L210,70 L180,90"
                          stroke="#FF6B00"
                          strokeWidth="3"
                          fill="none"
                          className="lightning-path"
                        />
                      </svg>
                    </div>

                    <div className="combatant combatant-player">
                      <span>{(user?.displayName || 'U').charAt(0).toUpperCase()}</span>
                    </div>
                    <div className={`clash-vs ${clashActive ? 'active' : ''}`}>VS</div>
                    <div className="combatant combatant-opponent">
                      <span>{(matchedData?.opponentName || 'O').charAt(0).toUpperCase()}</span>
                    </div>
                  </div>

                  <div className={`match-reveal-info ${matchRevealActive ? 'active' : ''}`} style={{ marginTop: '1.5rem' }}>
                    <h3 className="text-xl font-black text-white">Match Found!</h3>
                    <p className="text-[#FF6B00] font-bold">{matchedData?.opponentName || 'Opponent'}</p>
                    <p className="text-xs text-gray-400 mt-1">Entering Battle Room...</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </PageContainer>
      </main>

      {noCoinsModal && (
        <div
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%,-50%)',
            zIndex: 9999,
            background: 'rgba(10,10,12,0.95)',
            border: '1px solid rgba(255,61,0,0.3)',
            borderRadius: '1.5rem',
            padding: '2.5rem',
            textAlign: 'center',
            maxWidth: '400px',
            width: '90%',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          }}
        >
          <div
            style={{
              width: '60px',
              height: '60px',
              background: 'rgba(255,61,0,0.1)',
              border: '2px solid rgba(255,61,0,0.3)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem',
            }}
          >
            <span style={{ fontSize: '1.8rem' }}>🪙</span>
          </div>
          <h3 style={{ color: '#fff', fontSize: '1.4rem', fontWeight: 900, marginBottom: '0.5rem' }}>Not Enough Coins</h3>
          <p style={{ color: '#999', fontSize: '0.85rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
            {noCoinsModal.customMsg || (
              <>
                A <strong style={{ color: '#FF6B00' }}>{noCoinsModal.difficulty}</strong> battle requires{' '}
                <strong style={{ color: '#FF6B00' }}>{noCoinsModal.cost} coins</strong>.
                <br />
                You only have <strong style={{ color: '#FF3D00' }}>{noCoinsModal.coins} coins</strong>.
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => setNoCoinsModal(null)}
            style={{
              padding: '0.8rem 2.5rem',
              borderRadius: '100px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#fff',
              fontWeight: 800,
              fontSize: '0.8rem',
              cursor: 'pointer',
              textTransform: 'uppercase',
            }}
          >
            Got it
          </button>
        </div>
      )}

      {inviteModalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.85)', zIndex: 1000 }}
          onClick={() => setInviteModalOpen(false)}
        >
          <div
            className="card w-full max-w-md p-6"
            style={{ background: '#141418', border: '1px solid var(--border)', borderRadius: '16px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black text-white">Recruit Teammate</h3>
                <p className="text-xs text-[#FF6B00]">Mission Difficulty: {selectedDifficulty}</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInviteModalOpen(false)}>
                ✕
              </button>
            </div>

            {friendsLoading ? (
              <div className="loading-spinner"></div>
            ) : friends.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                No friends found. Add friends to play 2 vs 2!
              </p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {friends.map((friend) => (
                  <div key={friend.userId} className="friend-item">
                    <div className="friend-info">
                      <div className="friend-avatar-container">
                        <span className="friend-avatar">
                          {(friend.displayName ? friend.displayName[0] : friend.username[0]).toUpperCase()}
                        </span>
                        <span className={`status-indicator ${friend.isOnline ? 'online' : 'offline'}`}></span>
                      </div>
                      <div className="friend-details">
                        <span className="friend-name">{friend.displayName || friend.username}</span>
                        <span className="status-text">{friend.isOnline ? 'Active Now' : 'Offline'}</span>
                      </div>
                    </div>
                    {friend.isOnline ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => recruitFriend(friend.userId)}
                      >
                        Invite
                      </button>
                    ) : (
                      <button type="button" className="btn btn-disabled btn-sm" disabled>
                        Invite
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {pulseOverlay && (
        <div className="hud-pulse-overlay">
          <div className="hud-pulse-card">
            <div className="hud-pulse-loader"></div>
            <div className="hud-pulse-text">Establishing Link...</div>
            <p style={{ color: 'var(--text-secondary)', marginTop: '-1rem' }}>Waiting for friend to accept mission</p>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ marginTop: '1rem' }}
              onClick={() => {
                if (rePingIntervalRef.current) {
                  clearInterval(rePingIntervalRef.current);
                  rePingIntervalRef.current = null;
                }
                setPulseOverlay(false);
              }}
            >
              Cancel Request
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

