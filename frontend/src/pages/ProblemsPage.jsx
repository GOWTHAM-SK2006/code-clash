import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';

export default function ProblemsPage() {
  const [problems, setProblems] = useState([]);
  const [solvedIds, setSolvedIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [probs, subs] = await Promise.all([
          api.getProblems(),
          api.isLoggedIn() ? api.getSubmissions().catch(() => []) : Promise.resolve([]),
        ]);
        setProblems(Array.isArray(probs) ? probs : []);
        const s = new Set((subs || []).filter((x) => x.status === 'ACCEPTED').map((x) => x.problemId));
        setSolvedIds(s);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = problems.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return String(p.title || '').toLowerCase().includes(q) || String(p.id || '').includes(q);
  });

  return (
    <div>
      <Navbar activePage="problems" />

      <main className="page-content">
        <div className="container">
          <div className="page-header">
            <h1>Problem Catalog</h1>
            <p>Practice coding problems and earn coins for accepted solutions</p>
          </div>

          <div className="mb-6 max-w-xl mx-auto">
            <input
              type="text"
              placeholder="Search by problem number or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#1e1e2e]/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF6B00]"
            />
          </div>

          <div className="card">
            {loading ? (
              <div className="spinner"></div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <p>No problems found.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((p) => {
                  const isSolved = solvedIds.has(p.id);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-[#FF6B00]/40 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <span className="font-mono text-xs text-gray-500">#{p.id}</span>
                        <div>
                          <div className="font-bold text-white">{p.title}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`badge badge-${(p.difficulty || 'easy').toLowerCase()}`}>
                              {p.difficulty}
                            </span>
                            <span className="text-xs text-[#FF6B00] font-semibold">🪙 {p.points || 10} pts</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {isSolved && (
                          <span className="text-xs font-bold text-green-400">✓ Solved</span>
                        )}
                        <Link to={`/problem?id=${p.id}`} className="btn btn-primary btn-sm">
                          Solve →
                        </Link>
                      </div>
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

