import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageContainer from '../components/PageContainer';
import { API_BASE } from '../services/api';
import { useTheme } from '../context/ThemeContext';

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
  const { theme, setTheme } = useTheme();
  const [section, setSection] = useState('dashboard');
  const [overview, setOverview] = useState(null);
  const [liveBattles, setLiveBattles] = useState([]);
  const [matchHistory, setMatchHistory] = useState([]);
  const [matchSearch, setMatchSearch] = useState('');
  const [problems, setProblems] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [events, setEvents] = useState([]);
  const [settings, setSettings] = useState(null);
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Create problem form
  const [newProb, setNewProb] = useState({
    title: '',
    difficulty: 'Easy',
    points: 10,
    description: '',
    testCases: '',
  });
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

  const showToast = (text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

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
        const list = await adminRequest('/live-battles');
        setLiveBattles(Array.isArray(list) ? list : []);
      } else if (sec === 'match-history') {
        const data = await adminRequest('/match-history');
        setMatchHistory(Array.isArray(data) ? data : data.matches || []);
      } else if (sec === 'problems') {
        const list = await adminRequest('/problems');
        setProblems(Array.isArray(list) ? list : []);
      } else if (sec === 'users') {
        const list = await adminRequest('/users');
        setUsers(Array.isArray(list) ? list : []);
      } else if (sec === 'leaderboard') {
        const list = await adminRequest('/leaderboard');
        setLeaderboard(Array.isArray(list) ? list : []);
      } else if (sec === 'events') {
        const list = await adminRequest('/events');
        setEvents(Array.isArray(list) ? list : []);
      } else if (sec === 'settings') {
        const [s, langs] = await Promise.all([
          adminRequest('/settings'),
          adminRequest('/languages').catch(() => []),
        ]);
        setSettings(s);
        setLanguages(Array.isArray(langs) ? langs : []);
      }
    } catch (e) {
      showToast(e.message || 'Failed to load admin data', 'error');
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
    return (
      String(u.username || '').toLowerCase().includes(q) ||
      String(u.displayName || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q)
    );
  });

  const filteredMatches = matchHistory.filter((m) => {
    const q = matchSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(m.id || '').includes(q) ||
      String(m.problemTitle || '').toLowerCase().includes(q) ||
      String(m.status || '').toLowerCase().includes(q) ||
      String(m.mode || '').toLowerCase().includes(q)
    );
  });

  const handleCreateProblem = async (e) => {
    e.preventDefault();
    try {
      await adminRequest('/problems', { method: 'POST', body: JSON.stringify(newProb) });
      setNewProb({ title: '', difficulty: 'Easy', points: 10, description: '', testCases: '' });
      showToast('Problem created successfully!');
      loadSection('problems');
    } catch (err) {
      showToast(err.message, 'error');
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
      showToast('Event created successfully!');
      loadSection('events');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    try {
      await adminRequest('/settings', { method: 'PUT', body: JSON.stringify(settings) });
      showToast('Platform settings saved!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const stats = overview?.stats || overview || {};
  const dailySubmissions = overview?.charts?.dailySubmissions || [];
  const maxDailyCount = Math.max(1, ...dailySubmissions.map((d) => Number(d.count || d.submissions || 0)));

  return (
    <div className="cc-admin-page">
      {/* Admin Top Navbar */}
      <nav className="navbar cc-admin-navbar">
        <Link to="/admin-dashboard" className="logo">
          ⚡ Code<span>Clash</span>
          <span className="cc-admin-pill">ADMIN</span>
        </Link>

        <div className="cc-admin-nav-tabs" role="tablist" aria-label="Admin sections">
          {navTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={section === t.id}
              className={`cc-admin-nav-btn ${section === t.id ? 'active' : ''}`}
              onClick={() => setSection(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="cc-admin-nav-right">
          <button
            type="button"
            className="cc-theme-btn"
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? '☀️' : '🌙'}
          </button>
          <button type="button" className="icon-logout-btn" onClick={handleAdminLogout} title="Logout">
            ⏻
          </button>
        </div>
      </nav>

      <main className="page-content cc-admin-main">
        <PageContainer>
          {toast && (
            <div className={`alert alert-${toast.type}`} style={{ display: 'block', marginBottom: '1rem' }}>
              {toast.text}
            </div>
          )}

          {/* Header */}
          <header className="cc-admin-hero">
            <div>
              <h1 className="cc-ref-title">
                🛡️ Admin <span>Control Center</span>
              </h1>
              <p className="cc-ref-subtitle">Live platform telemetry, moderation, events, and configuration</p>
              <div className="cc-ref-accent-bar"></div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => loadSection(section)}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </header>

          {loading ? (
            <div className="cc-admin-loading">
              <div className="loading-spinner"></div>
            </div>
          ) : section === 'dashboard' ? (
            <div className="cc-admin-stack">
              {/* 5 Real Telemetry Cards */}
              <div className="cc-admin-stats-grid">
                <div className="cc-admin-stat-card cc-admin-stat-purple">
                  <div className="cc-admin-stat-lbl">Total Users</div>
                  <div className="cc-admin-stat-val">{stats.totalUsers ?? 0}</div>
                </div>
                <div className="cc-admin-stat-card cc-admin-stat-orange">
                  <div className="cc-admin-stat-lbl">Active Battles</div>
                  <div className="cc-admin-stat-val">{stats.activeBattles ?? 0}</div>
                </div>
                <div className="cc-admin-stat-card cc-admin-stat-blue">
                  <div className="cc-admin-stat-lbl">Total Problems</div>
                  <div className="cc-admin-stat-val">{stats.totalProblems ?? 0}</div>
                </div>
                <div className="cc-admin-stat-card cc-admin-stat-green">
                  <div className="cc-admin-stat-lbl">Total Battles Played</div>
                  <div className="cc-admin-stat-val">{stats.totalBattlesPlayed ?? stats.totalBattles ?? 0}</div>
                </div>
                <div className="cc-admin-stat-card cc-admin-stat-gold">
                  <div className="cc-admin-stat-lbl">Total Submissions</div>
                  <div className="cc-admin-stat-val">{stats.totalSubmissions ?? 0}</div>
                </div>
              </div>

              {/* Daily Submissions Activity Chart */}
              <div className="cc-admin-card">
                <div className="cc-admin-card-head">
                  <h2>📈 Daily Submissions (Last 7 Days)</h2>
                  <span className="cc-fr-count-pill">Live DB Data</span>
                </div>
                {dailySubmissions.length === 0 ? (
                  <div className="empty-gaming">
                    <div className="empty-text">No submission telemetry recorded yet.</div>
                  </div>
                ) : (
                  <div className="cc-admin-chart-bars">
                    {dailySubmissions.map((d, idx) => {
                      const val = Number(d.count || d.submissions || 0);
                      const heightPct = Math.max(8, Math.round((val / maxDailyCount) * 100));
                      return (
                        <div key={d.date || d.label || idx} className="cc-admin-bar-col">
                          <span className="cc-admin-bar-val">{val}</span>
                          <div className="cc-admin-bar-track">
                            <div className="cc-admin-bar-fill" style={{ height: `${heightPct}%` }}></div>
                          </div>
                          <span className="cc-admin-bar-lbl">{d.date || d.label || ''}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Quick Navigation Shortcuts */}
              <div className="cc-admin-quick-grid">
                <button type="button" className="cc-admin-quick-card" onClick={() => setSection('users')}>
                  <span>👥</span>
                  <div>
                    <strong>Manage Users</strong>
                    <small>Search, reset stats, ban or unban</small>
                  </div>
                </button>
                <button type="button" className="cc-admin-quick-card" onClick={() => setSection('problems')}>
                  <span>💻</span>
                  <div>
                    <strong>Manage Problems</strong>
                    <small>Add coding challenges &amp; test cases</small>
                  </div>
                </button>
                <button type="button" className="cc-admin-quick-card" onClick={() => setSection('events')}>
                  <span>🔥</span>
                  <div>
                    <strong>Manage Events</strong>
                    <small>Schedule tournaments &amp; bidding</small>
                  </div>
                </button>
                <button type="button" className="cc-admin-quick-card" onClick={() => setSection('settings')}>
                  <span>⚙️</span>
                  <div>
                    <strong>Platform Settings</strong>
                    <small>Maintenance, registrations &amp; languages</small>
                  </div>
                </button>
              </div>
            </div>
          ) : section === 'live-battles' ? (
            <div className="cc-admin-card">
              <div className="cc-admin-card-head">
                <h2>⚔️ Live Battles ({liveBattles.length})</h2>
              </div>
              {liveBattles.length === 0 ? (
                <div className="empty-gaming">
                  <div className="empty-icon">⚔️</div>
                  <div className="empty-text">No live battles right now</div>
                </div>
              ) : (
                <div className="cc-admin-list">
                  {liveBattles.map((b) => (
                    <div key={b.id} className="cc-admin-row">
                      <div>
                        <div className="cc-admin-row-title">
                          Battle #{b.id} ({b.mode || '1v1'}) — <span className="cc-admin-status-tag">{b.status}</span>
                        </div>
                        <div className="cc-admin-row-sub">{b.problemTitle || 'Coding Challenge'}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={async () => {
                          await adminRequest(`/live-battles/${b.id}/force-end`, { method: 'POST' });
                          showToast(`Battle #${b.id} ended`);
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
            <div className="cc-admin-card">
              <div className="cc-admin-card-head">
                <h2>📜 Match History ({filteredMatches.length})</h2>
                <input
                  type="text"
                  className="form-input cc-admin-search"
                  placeholder="Search battle ID, problem, status..."
                  value={matchSearch}
                  onChange={(e) => setMatchSearch(e.target.value)}
                />
              </div>
              {filteredMatches.length === 0 ? (
                <div className="empty-gaming">
                  <div className="empty-icon">📜</div>
                  <div className="empty-text">No matches found</div>
                </div>
              ) : (
                <div className="cc-admin-list">
                  {filteredMatches.slice(0, 60).map((m, i) => (
                    <div key={m.id || i} className="cc-admin-row">
                      <div>
                        <div className="cc-admin-row-title">
                          #{m.id} • {m.mode || '1v1'} • {m.problemTitle || 'Problem'}
                        </div>
                        {m.winnerName && <div className="cc-admin-row-sub">Winner: {m.winnerName}</div>}
                      </div>
                      <span className="cc-fr-count-pill">{m.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : section === 'problems' ? (
            <div className="cc-admin-stack">
              <form className="cc-admin-card cc-admin-form" onSubmit={handleCreateProblem}>
                <div className="cc-admin-card-head">
                  <h2>➕ Add New Problem</h2>
                </div>
                <div className="cc-admin-form-grid-3">
                  <div>
                    <label className="cc-prof-field-lbl">Problem Title</label>
                    <input
                      className="form-input"
                      placeholder="e.g. Two Sum"
                      value={newProb.title}
                      onChange={(e) => setNewProb({ ...newProb, title: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="cc-prof-field-lbl">Difficulty</label>
                    <select
                      className="form-input"
                      value={newProb.difficulty}
                      onChange={(e) => setNewProb({ ...newProb, difficulty: e.target.value })}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                  <div>
                    <label className="cc-prof-field-lbl">Points</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="10"
                      value={newProb.points}
                      onChange={(e) => setNewProb({ ...newProb, points: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div>
                  <label className="cc-prof-field-lbl">Description</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    placeholder="Problem statement, constraints, and examples..."
                    value={newProb.description}
                    onChange={(e) => setNewProb({ ...newProb, description: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="cc-prof-field-lbl">Test Cases JSON</label>
                  <textarea
                    className="form-input"
                    rows={2}
                    placeholder='[{"input":"1 2","expected":"3","sample":true}]'
                    value={newProb.testCases}
                    onChange={(e) => setNewProb({ ...newProb, testCases: e.target.value })}
                  />
                </div>
                <div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Create Problem
                  </button>
                </div>
              </form>

              <div className="cc-admin-card">
                <div className="cc-admin-card-head">
                  <h2>💻 Problems ({problems.length})</h2>
                </div>
                {problems.length === 0 ? (
                  <div className="empty-gaming">
                    <div className="empty-text">No problems created yet</div>
                  </div>
                ) : (
                  <div className="cc-admin-list">
                    {problems.map((p) => (
                      <div key={p.id} className="cc-admin-row">
                        <div>
                          <div className="cc-admin-row-title">
                            #{p.id} {p.title}
                          </div>
                          <div className="cc-admin-row-sub">
                            {p.difficulty} • {p.points} pts
                          </div>
                        </div>
                        <button
                          type="button"
                          className="cc-fr-remove-btn"
                          onClick={async () => {
                            if (!window.confirm('Delete this problem?')) return;
                            await adminRequest(`/problems/${p.id}`, { method: 'DELETE' });
                            showToast('Problem deleted');
                            loadSection('problems');
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : section === 'users' ? (
            <div className="cc-admin-card">
              <div className="cc-admin-card-head">
                <h2>👥 Users ({filteredUsers.length})</h2>
                <input
                  className="form-input cc-admin-search"
                  placeholder="Search by username, name, or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>
              {filteredUsers.length === 0 ? (
                <div className="empty-gaming">
                  <div className="empty-text">No users found</div>
                </div>
              ) : (
                <div className="cc-admin-list">
                  {filteredUsers.map((u) => (
                    <div key={u.id} className="cc-admin-row">
                      <div>
                        <div className="cc-admin-row-title">
                          {u.displayName || u.username}{' '}
                          {u.banned && <span className="cc-admin-banned-tag">BANNED</span>}
                        </div>
                        <div className="cc-admin-row-sub">
                          @{u.username}
                          {u.email ? ` • ${u.email}` : ''}
                          {u.mobileNumber ? ` • 📱 ${u.mobileNumber}` : ''} • 🪙 {u.coins ?? 0}
                        </div>
                      </div>
                      <div className="cc-admin-row-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={async () => {
                            await adminRequest(`/users/${u.id}/reset-stats`, { method: 'POST' });
                            showToast(`Reset stats for ${u.username}`);
                            loadSection('users');
                          }}
                        >
                          Reset Stats
                        </button>
                        <button
                          type="button"
                          className="cc-fr-remove-btn"
                          onClick={async () => {
                            await adminRequest(`/users/${u.id}/${u.banned ? 'unban' : 'ban'}`, { method: 'POST' });
                            showToast(`${u.banned ? 'Unbanned' : 'Banned'} ${u.username}`);
                            loadSection('users');
                          }}
                        >
                          {u.banned ? 'Unban' : 'Ban'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : section === 'leaderboard' ? (
            <div className="cc-admin-card">
              <div className="cc-admin-card-head">
                <h2>🏆 Leaderboard Control ({leaderboard.length})</h2>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={async () => {
                    if (!window.confirm('Reset entire leaderboard?')) return;
                    await adminRequest('/leaderboard/reset', { method: 'POST' });
                    showToast('Leaderboard reset');
                    loadSection('leaderboard');
                  }}
                >
                  Reset Leaderboard
                </button>
              </div>
              <div className="cc-admin-list">
                {leaderboard.map((u, idx) => (
                  <div key={u.id || idx} className="cc-admin-row">
                    <div>
                      <div className="cc-admin-row-title">
                        #{u.rank || idx + 1} {u.name || u.displayName || u.username}
                      </div>
                      <div className="cc-admin-row-sub">🪙 {u.coins ?? 0} Coins</div>
                    </div>
                    <div className="cc-admin-row-actions">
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
                        className="btn btn-sm btn-ghost"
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
            <div className="cc-admin-stack">
              <form className="cc-admin-card cc-admin-form" onSubmit={handleCreateEvent}>
                <div className="cc-admin-card-head">
                  <h2>🔥 Create Event</h2>
                </div>
                <div className="cc-admin-form-grid-3">
                  <div>
                    <label className="cc-prof-field-lbl">Event Title</label>
                    <input
                      className="form-input"
                      placeholder="Weekend Coding Cup"
                      value={newEvent.title}
                      onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="cc-prof-field-lbl">Entry Fee (Coins)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={newEvent.entryFee}
                      onChange={(e) => setNewEvent({ ...newEvent, entryFee: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="cc-prof-field-lbl">Max Participants</label>
                    <input
                      type="number"
                      className="form-input"
                      value={newEvent.maxParticipants}
                      onChange={(e) => setNewEvent({ ...newEvent, maxParticipants: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="cc-admin-form-grid-4">
                  <div>
                    <label className="cc-prof-field-lbl">Bidding Start</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={newEvent.biddingStart}
                      onChange={(e) => setNewEvent({ ...newEvent, biddingStart: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="cc-prof-field-lbl">Bidding End</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={newEvent.biddingEnd}
                      onChange={(e) => setNewEvent({ ...newEvent, biddingEnd: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="cc-prof-field-lbl">Contest Start</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={newEvent.contestStart}
                      onChange={(e) => setNewEvent({ ...newEvent, contestStart: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="cc-prof-field-lbl">Duration (Minutes)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={newEvent.contestDuration}
                      onChange={(e) => setNewEvent({ ...newEvent, contestDuration: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Create Event
                  </button>
                </div>
              </form>

              <div className="cc-admin-card">
                <div className="cc-admin-card-head">
                  <h2>📅 Scheduled Events ({events.length})</h2>
                </div>
                {events.length === 0 ? (
                  <div className="empty-gaming">
                    <div className="empty-text">No events scheduled</div>
                  </div>
                ) : (
                  <div className="cc-admin-list">
                    {events.map((ev) => (
                      <div key={ev.id} className="cc-admin-row">
                        <div>
                          <div className="cc-admin-row-title">{ev.title}</div>
                          <div className="cc-admin-row-sub">
                            Phase: {ev.phase} • Entry: 🪙 {ev.entryFee} • Max: 👥 {ev.maxParticipants}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="cc-fr-remove-btn"
                          onClick={async () => {
                            await adminRequest(`/events/${ev.id}`, { method: 'DELETE' });
                            showToast('Event deleted');
                            loadSection('events');
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : section === 'settings' && settings ? (
            <div className="cc-admin-card cc-admin-stack">
              <div className="cc-admin-card-head">
                <h2>⚙️ Platform Settings</h2>
              </div>

              <div className="cc-admin-settings-grid">
                <label className="cc-admin-toggle-row">
                  <input
                    type="checkbox"
                    checked={settings.platform?.allowRegistrations !== false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        platform: { ...settings.platform, allowRegistrations: e.target.checked },
                      })
                    }
                  />
                  <span>Allow New Registrations</span>
                </label>

                <label className="cc-admin-toggle-row">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.platform?.maintenanceMode)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        platform: { ...settings.platform, maintenanceMode: e.target.checked },
                      })
                    }
                  />
                  <span>Maintenance Mode</span>
                </label>

                <label className="cc-admin-toggle-row">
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

                <label className="cc-admin-toggle-row">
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
                  <h3 className="cc-admin-subhead">Supported Languages</h3>
                  <div className="cc-admin-lang-row">
                    {languages.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        className={`btn btn-sm ${l.enabled ? 'btn-primary' : 'btn-ghost'}`}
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

              <div>
                <button type="button" className="btn btn-primary" onClick={handleSaveSettings}>
                  Save Settings
                </button>
              </div>
            </div>
          ) : null}
        </PageContainer>
      </main>
    </div>
  );
}
