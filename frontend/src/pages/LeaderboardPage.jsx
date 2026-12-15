import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';

function computeLevel(u) {
  const solved = u.problemsSolved || 0;
  const wins = u.battleWins || 0;
  const attended = u.battlesAttended || 0;
  const losses = Math.max(0, attended - wins);
  const totalXp = solved * 100 + wins * 50 + losses * 10;
  return Math.max(1, Math.floor(totalXp / 250) + 1);
}

function RankBadge({ rank }) {
  if (rank <= 3) {
    const cls = rank === 1 ? 'cc-lb-medal-gold' : rank === 2 ? 'cc-lb-medal-silver' : 'cc-lb-medal-bronze';
    return (
      <span className={`cc-lb-medal ${cls}`} aria-label={`Rank ${rank}`}>
        <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M8 28C5.5 23.5 5 17.5 7 12.5M32 28C34.5 23.5 35 17.5 33 12.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M11 26L13 14L20 19L27 14L29 26H11Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <text x="20" y="24.5" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
            {rank}
          </text>
        </svg>
      </span>
    );
  }
  return <span className="cc-lb-rank-num">#{rank}</span>;
}

export default function LeaderboardPage() {
  const [ranked, setRanked] = useState(() => {
    const cached = api.peekCache('/leaderboard');
    if (!Array.isArray(cached)) return [];
    return cached
      .map((u) => ({
        ...u,
        score: (u.totalCoins || 0) * 2 + (u.battleWins || 0) * 2 + (u.battlesAttended || 0),
        level: computeLevel(u),
        department: u.department || api.getDepartment(u.username),
      }))
      .sort((a, b) => b.score - a.score)
      .map((u, i) => ({ ...u, rank: i + 1 }));
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(() => !api.peekCache('/leaderboard'));
  const [error, setError] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const loadLeaderboard = useCallback(async () => {
    if (!api.peekCache('/leaderboard')) setLoading(true);
    setError(false);
    try {
      const list = await api.getLeaderboard();
      const sorted = (list || [])
        .map((u) => ({
          ...u,
          score: (u.totalCoins || 0) * 2 + (u.battleWins || 0) * 2 + (u.battlesAttended || 0),
          level: computeLevel(u),
          department: u.department || api.getDepartment(u.username),
        }))
        .sort((a, b) => b.score - a.score)
        .map((u, i) => ({ ...u, rank: i + 1 }));
      setRanked(sorted);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const q = searchQuery.toLowerCase().trim();
  const filtered = (
    q
      ? ranked.filter(
          (u) =>
            u.username.toLowerCase().includes(q) ||
            (u.displayName && u.displayName.toLowerCase().includes(q))
        )
      : ranked
  ).map((u, i) => ({ ...u, displayRank: q ? i + 1 : u.rank }));

  const modalPlayed = selectedUser?.battlesAttended || 0;
  const modalWon = selectedUser?.battleWins || 0;
  const modalWinRate = modalPlayed > 0 ? Math.round((modalWon / modalPlayed) * 100) : 0;

  return (
    <div className="cc-lb-page">
      <Navbar activePage="leaderboard" />

      <main className="page-content cc-lb-main">
        <PageContainer>
          {/* Hero Heading + Trophy Showcase */}
          <header className="cc-lb-hero">
            <div className="cc-lb-hero-left">
              <div className="cc-lb-title-row">
                <span className="cc-lb-hero-trophy" aria-hidden="true">
                  <svg width="42" height="42" viewBox="0 0 24 24" fill="url(#ccGoldGrad)">
                    <defs>
                      <linearGradient id="ccGoldGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#FFE066" />
                        <stop offset="100%" stopColor="#FF7A00" />
                      </linearGradient>
                    </defs>
                    <path d="M18 4h2a1 1 0 0 1 1 1v2a4 4 0 0 1-3.3 3.94A6 6 0 0 1 13 15.92V19h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-3.08A6 6 0 0 1 6.3 10.94 4 4 0 0 1 3 7V5a1 1 0 0 1 1-1h2V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1zM5 6v1a2 2 0 0 0 1.4 1.9A6 6 0 0 1 6 7V6H5zm14 0h-1v1a6 6 0 0 1-.4 1.9A2 2 0 0 0 19 7V6z" />
                  </svg>
                </span>
                <div>
                  <h1 className="cc-lb-title">
                    Global <span>Leaderboard</span>
                  </h1>
                  <p className="cc-lb-subtitle">Top coders ranked by coins, wins, and battles</p>
                  <div className="cc-lb-accent-bar"></div>
                </div>
              </div>
            </div>

            <div className="cc-lb-trophy-showcase" aria-hidden="true">
              <div className="cc-lb-showcase-glow"></div>
              <svg width="110" height="96" viewBox="0 0 120 104" fill="none">
                <path
                  d="M28 74C16 62 15 41 25 26M92 74C104 62 105 41 95 26"
                  stroke="#FFA726"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.85"
                />
                <path
                  d="M36 78C26 68 25 50 32 37M84 78C94 68 95 50 88 37"
                  stroke="#FF7043"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.65"
                />
                <path
                  d="M38 22H82V46C82 58.15 72.15 68 60 68C47.85 68 38 58.15 38 46V22Z"
                  fill="url(#cupGrad)"
                  stroke="#FFD54F"
                  strokeWidth="2"
                />
                <path
                  d="M38 28H29C25 28 24 33 25 39C26 45 31 48 38 48M82 28H91C95 28 96 33 95 39C94 45 89 48 82 48"
                  stroke="#FFB300"
                  strokeWidth="2.5"
                />
                <rect x="55" y="68" width="10" height="14" fill="#FFB300" />
                <rect x="42" y="82" width="36" height="8" rx="4" fill="#FF8F00" />
                <text x="60" y="49" textAnchor="middle" fill="#1B0F05" fontSize="15" fontWeight="900" fontFamily="monospace">
                  &lt;/&gt;
                </text>
                <defs>
                  <linearGradient id="cupGrad" x1="38" y1="22" x2="82" y2="68" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FFE082" />
                    <stop offset="0.55" stopColor="#FF9800" />
                    <stop offset="1" stopColor="#E65100" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </header>

          {/* Search Input */}
          <div className="cc-lb-search-wrap">
            <span className="cc-lb-search-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              className="cc-lb-search-input"
              placeholder="Search coder..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search coder"
            />
          </div>

          {/* Leaderboard Table Card */}
          <section className="cc-lb-table-card" aria-label="Leaderboard rankings">
            {loading ? (
              <div className="cc-lb-state">
                <div className="loading-spinner"></div>
                <p>Loading rankings...</p>
              </div>
            ) : error ? (
              <div className="cc-lb-state">
                <p>Could not load leaderboard.</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={loadLeaderboard}>
                  Retry
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="cc-lb-state">
                <span style={{ fontSize: '1.8rem' }}>🔍</span>
                <p>No matching coders found.</p>
              </div>
            ) : (
              <div className="cc-lb-table-scroll">
                <table className="cc-lb-table">
                  <thead>
                    <tr>
                      <th className="col-rank">#</th>
                      <th className="col-coder">👤 Coder</th>
                      <th className="col-stat">🪙 Coins</th>
                      <th className="col-stat">⚔️ Wins</th>
                      <th className="col-stat">📚 Battles</th>
                      <th className="col-level">⭐ Level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((u, idx) => {
                      const rank = u.displayRank;
                      const tierClass =
                        rank === 1
                          ? 'cc-lb-row-gold'
                          : rank === 2
                          ? 'cc-lb-row-silver'
                          : rank === 3
                          ? 'cc-lb-row-bronze'
                          : '';
                      const lvlClass =
                        rank === 1
                          ? 'cc-lvl-gold'
                          : rank === 2
                          ? 'cc-lvl-silver'
                          : rank === 3
                          ? 'cc-lvl-bronze'
                          : 'cc-lvl-default';
                      const initial = (u.displayName || u.username || 'U').trim().charAt(0).toUpperCase();

                      return (
                        <tr
                          key={u.username}
                          className={`cc-lb-row ${tierClass}`}
                          style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                          onClick={() => setSelectedUser(u)}
                        >
                          <td className="col-rank">
                            <RankBadge rank={rank} />
                          </td>
                          <td className="col-coder">
                            <div className="cc-lb-coder-cell">
                              <span className="cc-lb-avatar">
                                {u.avatarUrl ? (
                                  <img src={u.avatarUrl} alt={u.displayName || u.username} className="cc-avatar-img" />
                                ) : (
                                  initial
                                )}
                              </span>
                              <div className="cc-lb-coder-info">
                                <span className="cc-lb-coder-name">{u.displayName || u.username}</span>
                                <span className="cc-lb-coder-handle">@{u.username}</span>
                              </div>
                            </div>
                          </td>
                          <td className="col-stat">
                            <span className="cc-lb-metric">
                              <span className="cc-lb-coin-dot">🪙</span>
                              {(u.totalCoins || 0).toLocaleString()}
                            </span>
                          </td>
                          <td className="col-stat">
                            <span className="cc-lb-metric">⚔️ {u.battleWins || 0}</span>
                          </td>
                          <td className="col-stat">
                            <span className="cc-lb-metric">📚 {u.battlesAttended || 0}</span>
                          </td>
                          <td className="col-level">
                            <span className={`cc-lb-lvl-pill ${lvlClass}`}>LVL {u.level}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </PageContainer>
      </main>

      {selectedUser && (
        <div
          className="modal-overlay active"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setSelectedUser(null)}
        >
          <div className="card p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-black text-white">{selectedUser.displayName || selectedUser.username}</h3>
                <p className="text-xs text-gray-400">@{selectedUser.username}</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedUser(null)}>
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4 text-center">
              <div className="p-3 rounded-xl bg-white/5">
                <div className="text-xs text-gray-400">Rank</div>
                <div className="text-xl font-black text-[#FF6B00]">#{selectedUser.rank}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5">
                <div className="text-xs text-gray-400">Solved</div>
                <div className="text-xl font-black text-white">{selectedUser.problemsSolved || 0}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5">
                <div className="text-xs text-gray-400">Battles Played</div>
                <div className="text-xl font-black text-white">{modalPlayed}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5">
                <div className="text-xs text-gray-400">Battles Won</div>
                <div className="text-xl font-black text-green-400">{modalWon}</div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-400">Win Rate</span>
                <span className="font-bold text-white">{modalWinRate}%</span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-[#FF6B00]" style={{ width: `${modalWinRate}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
