import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_BASE } from '../services/api';

async function adminRequest(path, options = {}) {
  const token = localStorage.getItem('cc_admin_session') || '';
  const res = await fetch(`${API_BASE}/admin${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Session': token,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('cc_admin_session');
    window.location.href = '/login';
    throw new Error('Admin session expired');
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [section, setSection] = useState('dashboard');
  const [overview, setOverview] = useState(null);
  const [liveBattles, setLiveBattles] = useState([]);
  const [matchHistory, setMatchHistory] = useState([]);
  const [problems, setProblems] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [events, setEvents] = useState([]);
  const [settings, setSettings] = useState(null);
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(false);

  // Create problem form
  const [newProb, setNewProb] = useState({ title: '', difficulty: 'Easy', points: 10, description: '', testCases: '' });
  // Create event form
  const [newEvent, setNewEvent] = useState({
    title: '',
    entryFee: 20,
    maxParticipants: 10,
    biddingStart: '',
    biddingEnd: '',
    contestStart: '',
    contestDuration: 30,
  });

  useEffect(() => {
    if (!localStorage.getItem('cc_admin_session')) {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  const loadSection = useCallback(async (sec) => {
    setLoading(true);
    try {
      if (sec === 'dashboard') {
        setOverview(await adminRequest('/overview'));
      } else if (sec === 'live-battles') {
        setLiveBattles(await adminRequest('/live-battles'));
      } else if (sec === 'match-history') {
        const data = await adminRequest('/match-history');
        setMatchHistory(Array.isArray(data) ? data : data.matches || []);
      } else if (sec === 'problems') {
        setProblems(await adminRequest('/problems'));
      } else if (sec === 'users') {
        setUsers(await adminRequest('/users'));
      } else if (sec === 'leaderboard') {
        setLeaderboard(await adminRequest('/leaderboard'));
      } else if (sec === 'events') {
        setEvents(await adminRequest('/events'));
      } else if (sec === 'settings') {
        const [s, langs] = await Promise.all([
          adminRequest('/settings'),
          adminRequest('/languages').catch(() => []),
        ]);
        setSettings(s);
        setLanguages(langs);
      }
    } catch (e) {
      console.error('Admin load failed:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSection(section);
  }, [section, loadSection]);

  const handleAdminLogout = () => {
    localStorage.removeItem('cc_admin_session');
    navigate('/login');
  };

  const navTabs = [
    { id: 'dashboard', label: '📊 Overview' },
    { id: 'live-battles', label: '⚔️ Live Battles' },
    { id: 'match-history', label: '📜 Match History' },
    { id: 'problems', label: '💻 Problems' },
    { id: 'users', label: '👥 Users' },
    { id: 'leaderboard', label: '🏆 Leaderboard' },
    { id: 'events', label: '🔥 Events' },
    { id: 'settings', label: '⚙️ Settings' },
  ];

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return String(u.username || '').toLowerCase().includes(q) || String(u.displayName || '').toLowerCase().includes(q);
  });

  const handleCreateProblem = async (e) => {
    e.preventDefault();
    try {
      await adminRequest('/problems', { method: 'POST', body: JSON.stringify(newProb) });
      setNewProb({ title: '', difficulty: 'Easy', points: 10, description: '', testCases: '' });
      loadSection('problems');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      await adminRequest('/events', { method: 'POST', body: JSON.stringify(newEvent) });
      setNewEvent({
        title: '',
        entryFee: 20,
        maxParticipants: 10,
        biddingStart: '',
        biddingEnd: '',
        contestStart: '',
        contestDuration: 30,
      });
      loadSection('events');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    try {
      await adminRequest('/settings', { method: 'PUT', body: JSON.stringify(settings) });
      alert('Settings saved!');
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0A0A0D', color: '#fff' }}>
      <nav className="navbar">
        <Link to="/admin-dashboard" className="logo">
          ⚡ Code<span>Clash</span> <span className="badge badge-medium ml-2">ADMIN</span>
        </Link>
        <div className="flex items-center gap-2 flex-wrap">
          {navTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${section === t.id ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setSection(t.id)}
            >
              {t.label}
            </button>
          ))}
          <button type="button" className="icon-logout-btn" onClick={handleAdminLogout} title="Logout">
            ⏻
          </button>
        </div>
      </nav>

      <main className="page-content">
        <div className="container" style={{ maxWidth: '1300px' }}>
          {loading ? (
            <div className="spinner"></div>
          ) : section === 'dashboard' && overview ? (
            <div className="space-y-6">
              <div className="dashboard-hero">
                <div className="hero-content">
                  <h1>Admin Control Center</h1>
                  <p>Live platform telemetry, moderation, and configuration</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="card p-5">
                  <div className="text-xs text-gray-400 uppercase">Total Users</div>
                  <div className="text-3xl font-black text-white mt-1">{overview.totalUsers ?? 0}</div>
                </div>
                <div className="card p-5">
                  <div className="text-xs text-gray-400 uppercase">Active Battles</div>
                  <div className="text-3xl font-black text-[#FF6B00] mt-1">{overview.activeBattles ?? 0}</div>
                </div>
                <div className="card p-5">
                  <div className="text-xs text-gray-400 uppercase">Total Problems</div>
                  <div className="text-3xl font-black text-white mt-1">{overview.totalProblems ?? 0}</div>
                </div>
                <div className="card p-5">
                  <div className="text-xs text-gray-400 uppercase">Total Battles</div>
                  <div className="text-3xl font-black text-green-400 mt-1">{overview.totalBattles ?? 0}</div>
                </div>
              </div>
            </div>
          ) : section === 'live-battles' ? (
            <div className="card p-6">
              <h2 className="text-xl font-black mb-4">⚔️ Live Battles</h2>
              {liveBattles.length === 0 ? (
                <p className="text-gray-400">No live battles right now.</p>
              ) : (
                <div className="space-y-2">
                  {liveBattles.map((b) => (
                    <div key={b.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5">
                      <div>
                        <div className="font-bold">
                          Battle #{b.id} ({b.mode || '1v1'}) — {b.status}
                        </div>
                        <div className="text-xs text-gray-400">{b.problemTitle || ''}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={async () => {
                          await adminRequest(`/live-battles/${b.id}/force-end`, { method: 'POST' });
                          loadSection('live-battles');
                        }}
                      >
                        Force End
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : section === 'match-history' ? (
            <div className="card p-6">
              <h2 className="text-xl font-black mb-4">📜 Match History</h2>
              <div className="space-y-2">
                {matchHistory.slice(0, 50).map((m, i) => (
                  <div key={m.id || i} className="flex items-center justify-between p-3 rounded-xl bg-white/5 text-sm">
                    <span>
                      #{m.id} • {m.mode || '1v1'} • {m.problemTitle || 'Problem'}
                    </span>
                    <span className="badge badge-medium">{m.status}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : section === 'problems' ? (
            <div className="space-y-6">
              <form className="card p-6 space-y-4" onSubmit={handleCreateProblem}>
                <h2 className="text-xl font-black">Add Problem</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    className="form-input"
                    placeholder="Title"
                    value={newProb.title}
                    onChange={(e) => setNewProb({ ...newProb, title: e.target.value })}
                    required
                  />
                  <select
                    className="form-input"
                    value={newProb.difficulty}
                    onChange={(e) => setNewProb({ ...newProb, difficulty: e.target.value })}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Points"
                    value={newProb.points}
                    onChange={(e) => setNewProb({ ...newProb, points: Number(e.target.value) })}
                  />
                </div>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Description"
                  value={newProb.description}
                  onChange={(e) => setNewProb({ ...newProb, description: e.target.value })}
                  required
                />
                <textarea
                  className="form-input"
                  rows={2}
                  placeholder='Test Cases JSON (e.g. [{"input":"1 2","expected":"3","sample":true}])'
                  value={newProb.testCases}
                  onChange={(e) => setNewProb({ ...newProb, testCases: e.target.value })}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Create Problem
                </button>
              </form>

              <div className="card p-6">
                <h2 className="text-xl font-black mb-4">Problems ({problems.length})</h2>
                <div className="space-y-2">
                  {problems.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                      <div>
                        <span className="font-bold">#{p.id} {p.title}</span>
                        <span className="ml-2 text-xs text-gray-400">
                          ({p.difficulty} • {p.points} pts)
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm text-red-400"
                        onClick={async () => {
                          if (!window.confirm('Delete problem?')) return;
                          await adminRequest(`/problems/${p.id}`, { method: 'DELETE' });
                          loadSection('problems');
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : section === 'users' ? (
            <div className="card p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h2 className="text-xl font-black">👥 Users ({filteredUsers.length})</h2>
                <input
                  className="form-input"
                  style={{ maxWidth: '260px' }}
                  placeholder="Search user..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                {filteredUsers.map((u) => (
                  <div key={u.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 flex-wrap gap-2">
                    <div>
                      <span className="font-bold">{u.displayName || u.username}</span>{' '}
                      <span className="text-xs text-gray-400">@{u.username} • {u.coins} 🪙</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={async () => {
                          await adminRequest(`/users/${u.id}/reset-stats`, { method: 'POST' });
                          loadSection('users');
                        }}
                      >
                        Reset Stats
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost text-red-400"
                        onClick={async () => {
                          await adminRequest(`/users/${u.id}/${u.banned ? 'unban' : 'ban'}`, { method: 'POST' });
                          loadSection('users');
                        }}
                      >
                        {u.banned ? 'Unban' : 'Ban'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : section === 'leaderboard' ? (
            <div className="card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black">🏆 Leaderboard Control</h2>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={async () => {
                    if (!window.confirm('Reset leaderboard?')) return;
                    await adminRequest('/leaderboard/reset', { method: 'POST' });
                    loadSection('leaderboard');
                  }}
                >
                  Reset Leaderboard
                </button>
              </div>
              <div className="space-y-2">
                {leaderboard.map((u, idx) => (
                  <div key={u.id || idx} className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                    <span>
                      #{idx + 1} <b>{u.displayName || u.username}</b> ({u.coins} 🪙)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={async () => {
                          await adminRequest(`/leaderboard/${u.id}/adjust-points`, {
                            method: 'POST',
                            body: JSON.stringify({ delta: 10 }),
                          });
                          loadSection('leaderboard');
                        }}
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={async () => {
                          await adminRequest(`/leaderboard/${u.id}/adjust-points`, {
                            method: 'POST',
                            body: JSON.stringify({ delta: -10 }),
                          });
                          loadSection('leaderboard');
                        }}
                      >
                        -10
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : section === 'events' ? (
            <div className="space-y-6">
              <form className="card p-6 space-y-3" onSubmit={handleCreateEvent}>
                <h2 className="text-xl font-black">Create Event</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    className="form-input"
                    placeholder="Event Title"
                    value={newEvent.title}
                    onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                    required
                  />
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Entry Fee"
                    value={newEvent.entryFee}
                    onChange={(e) => setNewEvent({ ...newEvent, entryFee: Number(e.target.value) })}
                  />
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Max Participants"
                    value={newEvent.maxParticipants}
                    onChange={(e) => setNewEvent({ ...newEvent, maxParticipants: Number(e.target.value) })}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={newEvent.biddingStart}
                    onChange={(e) => setNewEvent({ ...newEvent, biddingStart: e.target.value })}
                    required
                  />
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={newEvent.biddingEnd}
                    onChange={(e) => setNewEvent({ ...newEvent, biddingEnd: e.target.value })}
                    required
                  />
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={newEvent.contestStart}
                    onChange={(e) => setNewEvent({ ...newEvent, contestStart: e.target.value })}
                    required
                  />
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Duration (min)"
                    value={newEvent.contestDuration}
                    onChange={(e) => setNewEvent({ ...newEvent, contestDuration: Number(e.target.value) })}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  Create Event
                </button>
              </form>

              <div className="card p-6 space-y-2">
                <h2 className="text-xl font-black mb-2">Events ({events.length})</h2>
                {events.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                    <div>
                      <b>{ev.title}</b> <span className="text-xs text-gray-400">({ev.phase})</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost text-red-400"
                      onClick={async () => {
                        await adminRequest(`/events/${ev.id}`, { method: 'DELETE' });
                        loadSection('events');
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : section === 'settings' && settings ? (
            <div className="card p-6 space-y-6">
              <h2 className="text-xl font-black">⚙️ Platform Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.battle?.allowFullscreen !== false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        battle: { ...settings.battle, allowFullscreen: e.target.checked },
                      })
                    }
                  />
                  <span>Enforce Battle Fullscreen</span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.safety?.antiCheat !== false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        safety: { ...settings.safety, antiCheat: e.target.checked },
                      })
                    }
                  />
                  <span>Enable Anti-Cheat Tab Guard</span>
                </label>
              </div>
              {languages.length > 0 && (
                <div>
                  <h3 className="font-bold mb-2">Languages</h3>
                  <div className="flex flex-wrap gap-3">
                    {languages.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        className={`btn btn-sm ${l.enabled ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={async () => {
                          await adminRequest(`/languages/${l.id}/toggle?enabled=${!l.enabled}`, { method: 'PUT' });
                          loadSection('settings');
                        }}
                      >
                        {l.name}: {l.enabled ? 'ON' : 'OFF'}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <button type="button" className="btn btn-primary" onClick={handleSaveSettings}>
                Save Settings
              </button>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}

