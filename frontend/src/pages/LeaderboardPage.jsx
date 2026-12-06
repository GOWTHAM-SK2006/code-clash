import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';

export default function LeaderboardPage() {
  const [ranked, setRanked] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    api
      .getLeaderboard()
      .then((list) => {
        const sorted = (list || [])
          .map((u) => ({
            ...u,
            score: (u.totalCoins || 0) * 2 + (u.battleWins || 0) * 2 + (u.battlesAttended || 0),
            department: u.department || api.getDepartment(u.username),
          }))
          .sort((a, b) => b.score - a.score)
          .map((u, i) => ({ ...u, rank: i + 1 }));
        setRanked(sorted);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const q = searchQuery.toLowerCase().trim();
  const filtered = (
    q
      ? ranked.filter(
          (u) =>
            u.username.toLowerCase().includes(q) ||
            (u.displayName && u.displayName.toLowerCase().includes(q))
        )
      : ranked
  ).map((u, i) => ({ ...u, rank: i + 1 }));

  const isSearching = q.length > 0;
  const top3 = isSearching ? [] : filtered.slice(0, 3);
  const others = isSearching ? filtered : filtered.slice(3);
  const [p1, p2, p3] = [top3[0], top3[1], top3[2]];

  const modalPlayed = selectedUser?.battlesAttended || 0;
  const modalWon = selectedUser?.battleWins || 0;
  const modalWinRate = modalPlayed > 0 ? Math.round((modalWon / modalPlayed) * 100) : 0;

  return (
    <div>
      <Navbar activePage="leaderboard" />

      <main className="page-content">
        <PageContainer>
          <div className="page-header flex items-center justify-between flex-wrap gap-4 mb-8">
            <div>
              <h1>🏆 Global Leaderboard</h1>
              <p style={{ color: 'var(--text-secondary)' }}>Top coders ranked by coins, wins, and battles</p>
            </div>
            <input
              type="text"
              className="form-input"
              style={{ maxWidth: '280px' }}
              placeholder="Search coder..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="loading-spinner"></div>
          ) : error ? (
            <div className="empty-state">
              <p>Could not load leaderboard.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <span className="icon">🔍</span>
              <p>No matching coders found.</p>
            </div>
          ) : (
            <>
              {top3.length > 0 && (
                <div className="podium-container">
                  {p2 && (
                    <div className="podium-item second animate-up special-glow" onClick={() => setSelectedUser(p2)}>
                      <div className="rank-badge">2</div>
                      <div className="card-user">
                        <span className="name">{p2.displayName || p2.username}</span>
                        <span className="handle">@{p2.username}</span>
                      </div>
                      <div className="score-display">{p2.score}</div>
                      <div className="podium-stats">
                        <span className="stat-badge">⚔️ {p2.battleWins || 0}</span>
                        {p2.department && <span className="stat-badge">{p2.department}</span>}
                      </div>
                    </div>
                  )}

                  {p1 && (
                    <div className="podium-item first animate-up special-glow" onClick={() => setSelectedUser(p1)}>
                      <div className="rank-badge">1</div>
                      <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>👑</div>
                      <div className="card-user">
                        <span className="name" style={{ fontSize: '1.3rem' }}>
                          {p1.displayName || p1.username}
                        </span>
                        <span className="handle">@{p1.username}</span>
                      </div>
                      <div className="score-display">{p1.score}</div>
                      <div className="podium-stats">
                        <span className="stat-badge">⚔️ {p1.battleWins || 0}</span>
                        {p1.department && <span className="stat-badge">{p1.department}</span>}
                      </div>
                    </div>
                  )}

                  {p3 && (
                    <div className="podium-item third animate-up special-glow" onClick={() => setSelectedUser(p3)}>
                      <div className="rank-badge">3</div>
                      <div className="card-user">
                        <span className="name">{p3.displayName || p3.username}</span>
                        <span className="handle">@{p3.username}</span>
                      </div>
                      <div className="score-display">{p3.score}</div>
                      <div className="podium-stats">
                        <span className="stat-badge">⚔️ {p3.battleWins || 0}</span>
                        {p3.department && <span className="stat-badge">{p3.department}</span>}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="leaderboard-list animate-up">
                {others.map((u) => (
                  <div key={u.username} className="leaderboard-card" onClick={() => setSelectedUser(u)}>
                    <div className="card-rank">#{u.rank}</div>
                    <div className="card-user">
                      <span className="name">{u.displayName || u.username}</span>
                      <span className="handle">@{u.username}</span>
                    </div>
                    <div className="card-stats">
                      {u.department && (
                        <span className="stat-badge" style={{ fontSize: '8px' }}>
                          {u.department}
                        </span>
                      )}
                      <span>
                        <b>{u.battleWins || 0}</b> wins
                      </span>
                    </div>
                    <div className="card-score">{u.score}</div>
                  </div>
                ))}
              </div>
            </>
          )}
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

