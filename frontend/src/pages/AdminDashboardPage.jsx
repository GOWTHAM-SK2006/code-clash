import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Ban,
  BarChart3,
  Bell,
  Bot,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  FileCode2,
  Flag,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  Sun,
  Swords,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { API_BASE } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { ActivitySplineChart, RoleDonutChart } from '../components/AdminCharts';

const AVATAR_COLORS = ['#7c3aed', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#6366f1', '#0ea5e9', '#ef4444'];

const DATE_RANGES = [
  { days: 7, label: 'Last 7 Days' },
  { days: 14, label: 'Last 14 Days' },
  { days: 30, label: 'Last 30 Days' },
  { days: 90, label: 'Last 90 Days' },
];

const ACTIVITY_TABS = [
  { id: 'users', label: 'Users', chartKey: 'dailyUsers', unit: 'Users', accent: '#FF7900' },
  { id: 'battles', label: 'Battles', chartKey: 'dailyBattles', unit: 'Battles', accent: '#8148E8' },
  { id: 'submissions', label: 'Submissions', chartKey: 'dailySubmissions', unit: 'Submissions', accent: '#2563EB' },
  { id: 'xp', label: 'XP Earned', chartKey: 'dailyXpEarned', unit: 'XP', accent: '#10B981' },
];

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
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('cc_admin_session');
    window.location.href = '/login';
    throw new Error('Admin session expired');
  }
  if (!res.ok) throw new Error(data.error || data.message || `Request failed (${res.status})`);
  return data;
}

function avatarColor(name) {
  const s = String(name || 'U');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatElapsed(sec) {
  const s = Math.max(0, Number(sec || 0));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function AdminShieldIcon() {
  return (
    <span className="cc-adm-shield-badge" aria-hidden="true">
      <svg width="26" height="28" viewBox="0 0 28 30" fill="none">
        <defs>
          <linearGradient id="admShieldGrad" x1="0" y1="0" x2="28" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
        </defs>
        <path
          d="M14 1.5L25 5.6V14.2C25 21.1 20.1 26.2 14 28.5C7.9 26.2 3 21.1 3 14.2V5.6L14 1.5Z"
          fill="url(#admShieldGrad)"
        />
        <path
          d="M9.5 10L18.5 19M18.5 10L9.5 19"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function TrendIndicator({ pct, fallbackText }) {
  if (pct !== null && pct !== undefined && Number.isFinite(Number(pct))) {
    const num = Number(pct);
    const positive = num >= 0;
    return (
      <span className={`cc-adm-trend ${positive ? 'is-up' : 'is-down'}`}>
        {positive ? <TrendingUp size={12} aria-hidden="true" /> : <TrendingDown size={12} aria-hidden="true" />}
        {positive ? '+' : ''}
        {num.toFixed(1)}%
      </span>
    );
  }
  return <span className="cc-adm-trend is-neutral">{fallbackText}</span>;
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  const [section, setSection] = useState('dashboard');
  const [rangeDays, setRangeDays] = useState(7);
  const [rangeMenuOpen, setRangeMenuOpen] = useState(false);
  const [activityTab, setActivityTab] = useState('users');

  const [battlesOpen, setBattlesOpen] = useState(true);
  const [modOpen, setModOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const [overview, setOverview] = useState(null);
  const [activities, setActivities] = useState([]);
  const [liveBattles, setLiveBattles] = useState([]);
  const [matchHistory, setMatchHistory] = useState([]);
  const [matchSearch, setMatchSearch] = useState('');
  const [matchResultFilter, setMatchResultFilter] = useState('');
  const [problems, setProblems] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [aiUsers, setAiUsers] = useState([]);
  const [aiSearch, setAiSearch] = useState('');
  const [aiDiffFilter, setAiDiffFilter] = useState('');
  const [aiStatusFilter, setAiStatusFilter] = useState('');
  const [aiPage, setAiPage] = useState(1);
  const [aiSummary, setAiSummary] = useState(null);
  const [aiModal, setAiModal] = useState(null); // { mode: 'create' | 'edit', id?: number }
  const [aiForm, setAiForm] = useState({
    displayName: '',
    username: '',
    avatarUrl: '',
    description: '',
    difficulty: 'Medium',
    active: true,
  });
  const [aiSaving, setAiSaving] = useState(false);
  const [aiHistoryModal, setAiHistoryModal] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [events, setEvents] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [subStatusFilter, setSubStatusFilter] = useState('');
  const [reports, setReports] = useState([]);
  const [settings, setSettings] = useState(null);
  const [languages, setLanguages] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState(null);

  // Modals
  const [battleModal, setBattleModal] = useState(null);
  const [userModal, setUserModal] = useState(null);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);

  const [newProb, setNewProb] = useState({
    title: '',
    difficulty: 'Easy',
    points: 10,
    tags: '',
    description: '',
    functionSignature: '',
    starterCode: '',
    expectedOutput: '',
  });
  const [editingProbId, setEditingProbId] = useState(null);
  const [showProbForm, setShowProbForm] = useState(false);

  const [newEvent, setNewEvent] = useState({
    title: '',
    biddingTitle: '',
    contestTitle: '',
    entryFee: 20,
    maxParticipants: 10,
    biddingStartTime: '',
    contestStartTime: '',
    contestDuration: 30,
    problemIds: '',
  });
  const [showEventForm, setShowEventForm] = useState(false);

  const searchRef = useRef(null);
  const rangeRef = useRef(null);
  const headerMenusRef = useRef(null);

  const showToast = useCallback((text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('cc_admin_session')) {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  // Close popovers on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (rangeRef.current && !rangeRef.current.contains(e.target)) setRangeMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocused(false);
      if (headerMenusRef.current && !headerMenusRef.current.contains(e.target)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const loadSection = useCallback(
    async (sec, days = rangeDays) => {
      setLoading(true);
      setLoadError('');
      try {
        if (sec === 'dashboard' || sec === 'analytics') {
          const data = await adminRequest(`/overview?days=${days}`);
          setOverview(data);
        } else if (sec === 'activities') {
          const list = await adminRequest('/activities?limit=50');
          setActivities(Array.isArray(list) ? list : []);
        } else if (sec === 'live-battles') {
          const list = await adminRequest('/live-battles');
          setLiveBattles(Array.isArray(list) ? list : []);
        } else if (sec === 'match-history') {
          const qs = matchResultFilter ? `?result=${encodeURIComponent(matchResultFilter)}` : '';
          const data = await adminRequest(`/match-history${qs}`);
          setMatchHistory(Array.isArray(data) ? data : []);
        } else if (sec === 'problems') {
          const list = await adminRequest('/problems');
          setProblems(Array.isArray(list) ? list : []);
        } else if (sec === 'users' || sec === 'bans') {
          const list = await adminRequest('/users');
          setUsers(Array.isArray(list) ? list : []);
        } else if (sec === 'ai-users') {
          const [list, sum] = await Promise.all([
            adminRequest('/ai-users'),
            adminRequest('/ai-users/summary').catch(() => null),
          ]);
          setAiUsers(Array.isArray(list) ? list : []);
          if (sum) setAiSummary(sum);
        } else if (sec === 'leaderboard') {
          const list = await adminRequest('/leaderboard');
          setLeaderboard(Array.isArray(list) ? list : []);
        } else if (sec === 'events') {
          const list = await adminRequest('/events');
          setEvents(Array.isArray(list) ? list : []);
        } else if (sec === 'submissions') {
          const qs = subStatusFilter ? `?status=${encodeURIComponent(subStatusFilter)}` : '';
          const list = await adminRequest(`/submissions${qs}`);
          setSubmissions(Array.isArray(list) ? list : []);
        } else if (sec === 'reports') {
          const list = await adminRequest('/errors');
          setReports(Array.isArray(list) ? list : []);
        } else if (sec === 'settings') {
          const [s, langs] = await Promise.all([
            adminRequest('/settings'),
            adminRequest('/languages').catch(() => []),
          ]);
          setSettings(s);
          setLanguages(Array.isArray(langs) ? langs : []);
        }
      } catch (e) {
        setLoadError(e.message || 'Failed to load admin data.');
        showToast(e.message || 'Failed to load admin data', 'error');
      } finally {
        setLoading(false);
      }
    },
    [rangeDays, matchResultFilter, subStatusFilter, showToast]
  );

  useEffect(() => {
    loadSection(section, rangeDays);
  }, [section, rangeDays, loadSection]);

  // Preload lightweight data for global search when focused
  const handleGlobalSearchFocus = () => {
    setSearchFocused(true);
    if (!users.length) adminRequest('/users').then((l) => Array.isArray(l) && setUsers(l)).catch(() => {});
    if (!problems.length) adminRequest('/problems').then((l) => Array.isArray(l) && setProblems(l)).catch(() => {});
    if (!liveBattles.length) adminRequest('/live-battles').then((l) => Array.isArray(l) && setLiveBattles(l)).catch(() => {});
  };

  const goSection = (id, opts = {}) => {
    setSection(id);
    setMobileNavOpen(false);
    if (opts.openProbForm) setShowProbForm(true);
    if (opts.openEventForm) setShowEventForm(true);
    if (opts.search !== undefined) {
      if (id === 'users') setUserSearch(opts.search);
      if (id === 'match-history') setMatchSearch(opts.search);
    }
    setSearchFocused(false);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('cc_admin_session');
    navigate('/login');
  };

  const openBattleInspector = async (battleId) => {
    try {
      setBattleModal({ loading: true, id: battleId });
      const details = await adminRequest(`/live-battles/${battleId}`);
      setBattleModal({ loading: false, data: details });
    } catch (e) {
      setBattleModal(null);
      showToast(e.message || 'Could not load battle details', 'error');
    }
  };

  const openUserInspector = async (userId) => {
    try {
      setUserModal({ loading: true, id: userId });
      const details = await adminRequest(`/users/${userId}/details`);
      setUserModal({ loading: false, data: details });
    } catch (e) {
      setUserModal(null);
      showToast(e.message || 'Could not load user details', 'error');
    }
  };

  const handleSaveProblem = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newProb,
        points: Number(newProb.points) || 10,
        tags: String(newProb.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
      if (editingProbId) {
        await adminRequest(`/problems/${editingProbId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Problem updated successfully!');
      } else {
        await adminRequest('/problems', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Problem created successfully!');
      }
      setNewProb({
        title: '',
        difficulty: 'Easy',
        points: 10,
        tags: '',
        description: '',
        functionSignature: '',
        starterCode: '',
        expectedOutput: '',
      });
      setEditingProbId(null);
      setShowProbForm(false);
      loadSection('problems');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: newEvent.title.trim(),
        biddingTitle: (newEvent.biddingTitle || `${newEvent.title} Bidding`).trim(),
        contestTitle: (newEvent.contestTitle || `${newEvent.title} Contest`).trim(),
        entryFee: Number(newEvent.entryFee) || 0,
        maxParticipants: Number(newEvent.maxParticipants) || 10,
        biddingStartTime: newEvent.biddingStartTime,
        contestStartTime: newEvent.contestStartTime,
        contestDuration: Number(newEvent.contestDuration) || 30,
        problemIds: String(newEvent.problemIds || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await adminRequest('/events', { method: 'POST', body: JSON.stringify(payload) });
      setNewEvent({
        title: '',
        biddingTitle: '',
        contestTitle: '',
        entryFee: 20,
        maxParticipants: 10,
        biddingStartTime: '',
        contestStartTime: '',
        contestDuration: 30,
        problemIds: '',
      });
      setShowEventForm(false);
      showToast('Contest created successfully!');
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

  const handleChangeAdminPassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    setPwSaving(true);
    try {
      await adminRequest('/change-password', { method: 'POST', body: JSON.stringify(pwForm) });
      setPwForm({ currentPassword: '', newPassword: '' });
      setPwModalOpen(false);
      showToast('Admin password updated successfully!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPwSaving(false);
    }
  };

  // Global search results
  const globalMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return { users: [], battles: [], problems: [] };
    return {
      users: users
        .filter(
          (u) =>
            String(u.username || '').toLowerCase().includes(q) ||
            String(u.displayName || '').toLowerCase().includes(q) ||
            String(u.email || '').toLowerCase().includes(q)
        )
        .slice(0, 4),
      battles: liveBattles
        .filter(
          (b) =>
            String(b.id).includes(q) ||
            String(b.player1 || '').toLowerCase().includes(q) ||
            String(b.player2 || '').toLowerCase().includes(q) ||
            String(b.problemName || '').toLowerCase().includes(q)
        )
        .slice(0, 3),
      problems: problems
        .filter((p) => String(p.title || '').toLowerCase().includes(q) || String(p.difficulty || '').toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [globalQuery, users, liveBattles, problems]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        String(u.username || '').toLowerCase().includes(q) ||
        String(u.displayName || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.role || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const bannedUsers = useMemo(
    () => users.filter((u) => u.banned || String(u.role || '').toUpperCase() === 'BANNED'),
    [users]
  );

  const filteredMatches = useMemo(() => {
    const q = matchSearch.trim().toLowerCase();
    if (!q) return matchHistory;
    return matchHistory.filter(
      (m) =>
        String(m.id || '').includes(q) ||
        String(m.player1 || '').toLowerCase().includes(q) ||
        String(m.player2 || '').toLowerCase().includes(q) ||
        String(m.problem || '').toLowerCase().includes(q) ||
        String(m.winner || '').toLowerCase().includes(q) ||
        String(m.status || '').toLowerCase().includes(q)
    );
  }, [matchHistory, matchSearch]);

  const stats = overview?.stats || {};
  const charts = overview?.charts || {};
  const activeTabMeta = ACTIVITY_TABS.find((t) => t.id === activityTab) || ACTIVITY_TABS[0];
  const activeSeries = charts[activeTabMeta.chartKey] || [];
  const roleSlices = overview?.usersByRole || [];
  const recentActivities = overview?.recentActivities || [];
  const livePreview = overview?.liveBattles || [];
  const liveTotal = overview?.liveBattleCount ?? stats.activeBattles ?? 0;
  const rangeLabel = overview?.range?.label || `Last ${rangeDays} Days`;
  const notifCount = Number(stats.activeBattles || 0) + recentActivities.filter((a) => a.type === 'alert').length;

  const isBattlesActive = section === 'live-battles' || section === 'match-history';
  const isModActive = section === 'submissions' || section === 'reports' || section === 'bans';

  const renderActivityIcon = (type) => {
    if (type === 'user') return { Icon: Users, cls: 'is-purple' };
    if (type === 'battle') return { Icon: Swords, cls: 'is-orange' };
    if (type === 'event') return { Icon: CalendarDays, cls: 'is-rose' };
    return { Icon: AlertTriangle, cls: 'is-red' };
  };

  const renderDifficultyPill = (diff) => {
    const d = String(diff || 'Easy');
    const key = d.toLowerCase();
    return <span className={`cc-adm-diff-pill is-${key}`}>{d}</span>;
  };

  return (
    <div className="cc-adm-shell">
      {/* Full-Width Top Header Bar */}
      <header className="cc-adm-topbar">
        <div className="cc-adm-topbar-left">
          <button
            type="button"
            className="cc-adm-hamburger"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link to="/admin-dashboard" className="cc-adm-brand" onClick={() => goSection('dashboard')}>
            <Zap size={24} fill="#FF7900" color="#FF7900" aria-hidden="true" />
            <span>
              Code<b>Clash</b>
            </span>
            <span className="cc-adm-badge">ADMIN</span>
          </Link>
        </div>

        <div className="cc-adm-topbar-right" ref={headerMenusRef}>
          <div className="cc-adm-search-box" ref={searchRef}>
            <Search size={16} className="cc-adm-search-ico" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search users, battles, problems..."
              value={globalQuery}
              onFocus={handleGlobalSearchFocus}
              onChange={(e) => setGlobalQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && globalQuery.trim()) {
                  goSection('users', { search: globalQuery.trim() });
                }
              }}
            />
            {searchFocused && globalQuery.trim() && (
              <div className="cc-adm-search-drop" role="listbox">
                {!globalMatches.users.length &&
                !globalMatches.battles.length &&
                !globalMatches.problems.length ? (
                  <div className="cc-adm-search-empty">No matching records found.</div>
                ) : (
                  <>
                    {globalMatches.users.length > 0 && (
                      <div className="cc-adm-search-grp">
                        <small>Users</small>
                        {globalMatches.users.map((u) => (
                          <button
                            key={`u-${u.id}`}
                            type="button"
                            onClick={() => {
                              setSearchFocused(false);
                              openUserInspector(u.id);
                            }}
                          >
                            <Users size={13} /> {u.displayName || u.username} <span>@{u.username}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {globalMatches.battles.length > 0 && (
                      <div className="cc-adm-search-grp">
                        <small>Live Battles</small>
                        {globalMatches.battles.map((b) => (
                          <button
                            key={`b-${b.id}`}
                            type="button"
                            onClick={() => {
                              setSearchFocused(false);
                              openBattleInspector(b.id);
                            }}
                          >
                            <Swords size={13} /> {b.player1} vs {b.player2} <span>#{b.id}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {globalMatches.problems.length > 0 && (
                      <div className="cc-adm-search-grp">
                        <small>Problems</small>
                        {globalMatches.problems.map((p) => (
                          <button key={`p-${p.id}`} type="button" onClick={() => goSection('problems')}>
                            <Code2 size={13} /> {p.title} <span>{p.difficulty}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="cc-adm-icon-wrap">
            <button
              type="button"
              className="cc-adm-icon-btn"
              aria-label="Notifications"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
            >
              <Bell size={18} />
              {notifCount > 0 && <span className="cc-adm-notif-dot" />}
            </button>
            {notifOpen && (
              <div className="cc-adm-pop cc-adm-notif-pop" role="dialog" aria-label="Admin notifications">
                <div className="cc-adm-pop-head">
                  <strong>Alerts</strong>
                  <button type="button" onClick={() => { setNotifOpen(false); goSection('activities'); }}>
                    View All
                  </button>
                </div>
                {recentActivities.length === 0 ? (
                  <p className="cc-adm-pop-empty">No recent alerts.</p>
                ) : (
                  <div className="cc-adm-pop-list">
                    {recentActivities.slice(0, 5).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          goSection(a.targetSection || 'activities');
                        }}
                      >
                        <strong>{a.title}</strong>
                        <span>{a.description}</span>
                        <small>{formatRelativeTime(a.timestamp)}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="cc-adm-icon-btn"
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          <div className="cc-adm-icon-wrap">
            <button
              type="button"
              className="cc-adm-profile-btn"
              aria-expanded={profileOpen}
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
            >
              <span className="cc-adm-profile-avatar">A</span>
              <span className="cc-adm-profile-lbl">Admin</span>
            </button>
            {profileOpen && (
              <div className="cc-adm-pop cc-adm-profile-pop" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    setPwModalOpen(true);
                  }}
                >
                  <KeyRound size={15} /> Change Password
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    goSection('settings');
                  }}
                >
                  <Settings size={15} /> Platform Settings
                </button>
                <button type="button" role="menuitem" className="is-danger" onClick={handleAdminLogout}>
                  <LogOut size={15} /> Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="cc-adm-body">
        {mobileNavOpen && (
          <div className="cc-adm-sidebar-backdrop" onClick={() => setMobileNavOpen(false)} aria-hidden="true" />
        )}

        {/* Dark Navy Sidebar */}
        <aside className={`cc-adm-sidebar ${mobileNavOpen ? 'is-open' : ''}`} aria-label="Admin navigation">
          <nav className="cc-adm-nav">
            <button
              type="button"
              className={`cc-adm-nav-item ${section === 'dashboard' ? 'is-active' : ''}`}
              onClick={() => goSection('dashboard')}
            >
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </button>

            <button
              type="button"
              className={`cc-adm-nav-item ${section === 'users' ? 'is-active' : ''}`}
              onClick={() => goSection('users')}
            >
              <Users size={18} />
              <span>Users</span>
            </button>

            <button
              type="button"
              className={`cc-adm-nav-item ${section === 'ai-users' ? 'is-active' : ''}`}
              onClick={() => goSection('ai-users')}
            >
              <Bot size={18} />
              <span>AI Users</span>
            </button>

            <div className="cc-adm-nav-group">
              <button
                type="button"
                className={`cc-adm-nav-item ${isBattlesActive ? 'is-parent-active' : ''}`}
                aria-expanded={battlesOpen}
                onClick={() => setBattlesOpen((v) => !v)}
              >
                <Swords size={18} />
                <span>Battles</span>
                {battlesOpen ? <ChevronDown size={15} className="cc-adm-chev" /> : <ChevronRight size={15} className="cc-adm-chev" />}
              </button>
              {battlesOpen && (
                <div className="cc-adm-subnav">
                  <button
                    type="button"
                    className={`cc-adm-sub-item ${section === 'live-battles' ? 'is-active' : ''}`}
                    onClick={() => goSection('live-battles')}
                  >
                    <span className="cc-adm-live-pip" aria-hidden="true" />
                    <span>Live Battles</span>
                  </button>
                  <button
                    type="button"
                    className={`cc-adm-sub-item ${section === 'match-history' ? 'is-active' : ''}`}
                    onClick={() => goSection('match-history')}
                  >
                    <History size={14} aria-hidden="true" />
                    <span>Battle History</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className={`cc-adm-nav-item ${section === 'problems' ? 'is-active' : ''}`}
              onClick={() => goSection('problems')}
            >
              <Code2 size={18} />
              <span>Problems</span>
            </button>

            <button
              type="button"
              className={`cc-adm-nav-item ${section === 'events' ? 'is-active' : ''}`}
              onClick={() => goSection('events')}
            >
              <CalendarDays size={18} />
              <span>Events &amp; Contests</span>
            </button>

            <button
              type="button"
              className={`cc-adm-nav-item ${section === 'leaderboard' ? 'is-active' : ''}`}
              onClick={() => goSection('leaderboard')}
            >
              <BarChart3 size={18} />
              <span>Leaderboard</span>
            </button>

            <button
              type="button"
              className={`cc-adm-nav-item ${section === 'analytics' ? 'is-active' : ''}`}
              onClick={() => goSection('analytics')}
            >
              <Activity size={18} />
              <span>Reports &amp; Analytics</span>
            </button>

            <div className="cc-adm-nav-group">
              <button
                type="button"
                className={`cc-adm-nav-item ${isModActive ? 'is-parent-active' : ''}`}
                aria-expanded={modOpen}
                onClick={() => setModOpen((v) => !v)}
              >
                <Shield size={18} />
                <span>Moderation</span>
                {modOpen ? <ChevronDown size={15} className="cc-adm-chev" /> : <ChevronRight size={15} className="cc-adm-chev" />}
              </button>
              {modOpen && (
                <div className="cc-adm-subnav">
                  <button
                    type="button"
                    className={`cc-adm-sub-item ${section === 'submissions' ? 'is-active' : ''}`}
                    onClick={() => goSection('submissions')}
                  >
                    <FileCode2 size={14} aria-hidden="true" />
                    <span>Submissions</span>
                  </button>
                  <button
                    type="button"
                    className={`cc-adm-sub-item ${section === 'reports' ? 'is-active' : ''}`}
                    onClick={() => goSection('reports')}
                  >
                    <Flag size={14} aria-hidden="true" />
                    <span>Reports</span>
                  </button>
                  <button
                    type="button"
                    className={`cc-adm-sub-item ${section === 'bans' ? 'is-active' : ''}`}
                    onClick={() => goSection('bans')}
                  >
                    <Ban size={14} aria-hidden="true" />
                    <span>Bans</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className={`cc-adm-nav-item ${section === 'settings' ? 'is-active' : ''}`}
              onClick={() => goSection('settings')}
            >
              <Settings size={18} />
              <span>Platform Settings</span>
            </button>
          </nav>

          <div className="cc-adm-sidebar-foot">
            <div className="cc-adm-foot-card">
              <span className="cc-adm-foot-trophy" aria-hidden="true">
                <Trophy size={22} fill="#FBBF24" color="#B45309" />
              </span>
              <div>
                <strong>CodeClash Admin</strong>
                <small>Platform Control Center</small>
              </div>
            </div>
            <div className="cc-adm-version">v1.5.5</div>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="cc-adm-main">
          {toast && (
            <div className={`cc-adm-toast is-${toast.type}`} role="status">
              {toast.text}
            </div>
          )}

          {/* Page Title Bar */}
          <header className="cc-adm-page-head">
            <div className="cc-adm-page-title-group">
              <AdminShieldIcon />
              <div>
                <h1>
                  Admin <span>Control Center</span>
                </h1>
                <p>Manage users, battles, problems, events and platform configuration.</p>
              </div>
            </div>

            <div className="cc-adm-head-controls">
              {(section === 'dashboard' || section === 'analytics') && (
                <div className="cc-adm-range-wrap" ref={rangeRef}>
                  <button
                    type="button"
                    className="cc-adm-range-btn"
                    onClick={() => setRangeMenuOpen((v) => !v)}
                    aria-expanded={rangeMenuOpen}
                  >
                    <Calendar size={15} aria-hidden="true" />
                    <span>{rangeLabel}</span>
                    <ChevronRight size={14} className={rangeMenuOpen ? 'is-rot' : ''} aria-hidden="true" />
                  </button>
                  {rangeMenuOpen && (
                    <div className="cc-adm-range-menu" role="menu">
                      {DATE_RANGES.map((r) => (
                        <button
                          key={r.days}
                          type="button"
                          className={rangeDays === r.days ? 'is-active' : ''}
                          onClick={() => {
                            setRangeDays(r.days);
                            setRangeMenuOpen(false);
                          }}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                className="cc-adm-refresh-btn"
                title="Refresh data"
                aria-label="Refresh dashboard data"
                disabled={loading}
                onClick={() => loadSection(section, rangeDays)}
              >
                <RefreshCw size={17} className={loading ? 'cc-adm-spin' : ''} />
              </button>
            </div>
          </header>

          {loadError && !loading && (
            <div className="cc-adm-error-banner" role="alert">
              <ShieldAlert size={18} />
              <span>{loadError}</span>
              <button type="button" onClick={() => loadSection(section, rangeDays)}>Retry</button>
            </div>
          )}

          {loading && !overview && section === 'dashboard' ? (
            <div className="cc-adm-loading">
              <div className="loading-spinner" />
              <span>Loading live platform telemetry...</span>
            </div>
          ) : section === 'dashboard' ? (
            <div className="cc-adm-overview-grid">
              {/* Row 1: 5 Equal KPI Stat Cards */}
              <section className="cc-adm-kpi-row" aria-label="Platform statistics">
                <article className="cc-adm-kpi-card">
                  <span className="cc-adm-kpi-ico is-purple">
                    <Users size={24} />
                  </span>
                  <div className="cc-adm-kpi-copy">
                    <small>Total Users</small>
                    <strong>{Number(stats.totalUsers ?? 0).toLocaleString()}</strong>
                    <TrendIndicator
                      pct={stats.usersTrendPct}
                      fallbackText={
                        stats.newUsersInRange > 0
                          ? `+${stats.newUsersInRange} (${rangeDays}d)`
                          : 'Registered total'
                      }
                    />
                  </div>
                </article>

                <article className="cc-adm-kpi-card">
                  <span className="cc-adm-kpi-ico is-orange">
                    <Swords size={24} />
                  </span>
                  <div className="cc-adm-kpi-copy">
                    <small>Active Battles</small>
                    <strong>{Number(stats.activeBattles ?? 0).toLocaleString()}</strong>
                    <span className="cc-adm-trend is-live">
                      {stats.activeBattles > 0 ? 'Live right now' : 'No active matches'}
                    </span>
                  </div>
                </article>

                <article className="cc-adm-kpi-card">
                  <span className="cc-adm-kpi-ico is-blue">
                    <Code2 size={24} />
                  </span>
                  <div className="cc-adm-kpi-copy">
                    <small>Total Problems</small>
                    <strong>{Number(stats.totalProblems ?? 0).toLocaleString()}</strong>
                    <span className="cc-adm-trend is-neutral">Problem bank</span>
                  </div>
                </article>

                <article className="cc-adm-kpi-card">
                  <span className="cc-adm-kpi-ico is-amber">
                    <Play size={22} />
                  </span>
                  <div className="cc-adm-kpi-copy">
                    <small>Battles Played</small>
                    <strong>{Number(stats.totalBattlesPlayed ?? 0).toLocaleString()}</strong>
                    <TrendIndicator
                      pct={stats.battlesTrendPct}
                      fallbackText={
                        stats.battlesInRange > 0
                          ? `+${stats.battlesInRange} (${rangeDays}d)`
                          : 'All-time matches'
                      }
                    />
                  </div>
                </article>

                <article className="cc-adm-kpi-card">
                  <span className="cc-adm-kpi-ico is-violet">
                    <FileCode2 size={23} />
                  </span>
                  <div className="cc-adm-kpi-copy">
                    <small>Total Submissions</small>
                    <strong>{Number(stats.totalSubmissions ?? 0).toLocaleString()}</strong>
                    <TrendIndicator
                      pct={stats.submissionsTrendPct}
                      fallbackText={
                        stats.submissionsInRange > 0
                          ? `+${stats.submissionsInRange} (${rangeDays}d)`
                          : 'All-time runs'
                      }
                    />
                  </div>
                </article>
              </section>

              {/* Row 2: Platform Activity + Users by Role */}
              <section className="cc-adm-mid-row">
                <div className="cc-adm-card cc-adm-activity-card">
                  <div className="cc-adm-card-head">
                    <h2>
                      <BarChart3 size={19} className="is-orange" aria-hidden="true" />
                      Platform Activity
                    </h2>
                    <div className="cc-adm-pill-tabs" role="tablist" aria-label="Activity metric">
                      {ACTIVITY_TABS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          role="tab"
                          aria-selected={activityTab === t.id}
                          className={activityTab === t.id ? 'is-active' : ''}
                          onClick={() => setActivityTab(t.id)}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <ActivitySplineChart
                    data={activeSeries}
                    unitLabel={activeTabMeta.unit}
                    accent={activeTabMeta.accent}
                  />
                </div>

                <div className="cc-adm-card cc-adm-role-card">
                  <div className="cc-adm-card-head">
                    <h2>
                      <UserCheck size={19} className="is-orange" aria-hidden="true" />
                      Users by Role
                    </h2>
                  </div>
                  <RoleDonutChart slices={roleSlices} total={stats.totalUsers ?? 0} />
                </div>
              </section>

              {/* Row 3: Recent Activities + Live Battles + Quick Actions */}
              <section className="cc-adm-bot-row">
                <div className="cc-adm-card">
                  <div className="cc-adm-card-head">
                    <h2>
                      <Zap size={18} fill="#FF7900" color="#FF7900" aria-hidden="true" />
                      Recent Activities
                    </h2>
                    <button type="button" className="cc-adm-link-btn" onClick={() => goSection('activities')}>
                      View All
                    </button>
                  </div>

                  {recentActivities.length === 0 ? (
                    <div className="cc-adm-empty">No recent platform activities recorded yet.</div>
                  ) : (
                    <div className="cc-adm-act-list">
                      {recentActivities.slice(0, 5).map((item) => {
                        const { Icon, cls } = renderActivityIcon(item.type);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className="cc-adm-act-row"
                            onClick={() => goSection(item.targetSection || 'activities')}
                          >
                            <span className={`cc-adm-act-ico ${cls}`}>
                              <Icon size={16} />
                            </span>
                            <div className="cc-adm-act-copy">
                              <strong>{item.title}</strong>
                              <span>{item.description}</span>
                            </div>
                            <time>{formatRelativeTime(item.timestamp)}</time>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="cc-adm-card">
                  <div className="cc-adm-card-head">
                    <h2>
                      <Swords size={18} className="is-orange" aria-hidden="true" />
                      Live Battles <em>({liveTotal})</em>
                    </h2>
                    <button type="button" className="cc-adm-link-btn" onClick={() => goSection('live-battles')}>
                      View All <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  </div>

                  {livePreview.length === 0 ? (
                    <div className="cc-adm-empty">
                      <Swords size={26} />
                      <span>No active battles right now.</span>
                    </div>
                  ) : (
                    <div className="cc-adm-live-list">
                      {livePreview.slice(0, 4).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          className="cc-adm-live-row"
                          onClick={() => openBattleInspector(b.id)}
                          title="Inspect battle (read-only)"
                        >
                          <div className="cc-adm-versus">
                            <span className="cc-adm-p-chip">
                              <i style={{ background: avatarColor(b.player1) }}>
                                {String(b.player1 || 'P').charAt(0).toUpperCase()}
                              </i>
                              <strong>{b.player1}</strong>
                            </span>
                            <small>vs</small>
                            <span className="cc-adm-p-chip">
                              <i style={{ background: avatarColor(b.player2) }}>
                                {String(b.player2 || 'O').charAt(0).toUpperCase()}
                              </i>
                              <strong>{b.player2}</strong>
                            </span>
                          </div>
                          <div className="cc-adm-live-meta">
                            {renderDifficultyPill(b.difficulty)}
                            <span className="cc-adm-live-pill">
                              <i aria-hidden="true" /> Live
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="cc-adm-card">
                  <div className="cc-adm-card-head">
                    <h2>
                      <Rocket size={18} className="is-orange" aria-hidden="true" />
                      Quick Actions
                    </h2>
                  </div>
                  <div className="cc-adm-quick-list">
                    <button
                      type="button"
                      className="cc-adm-qbtn is-purple"
                      onClick={() => goSection('problems', { openProbForm: true })}
                    >
                      <Plus size={17} /> <span>Add New Problem</span>
                    </button>
                    <button
                      type="button"
                      className="cc-adm-qbtn is-amber"
                      onClick={() => goSection('events', { openEventForm: true })}
                    >
                      <Trophy size={16} /> <span>Create Contest</span>
                    </button>
                    <button
                      type="button"
                      className="cc-adm-qbtn is-blue"
                      onClick={() => goSection('users')}
                    >
                      <Users size={16} /> <span>Manage Users</span>
                    </button>
                    <button
                      type="button"
                      className="cc-adm-qbtn is-rose"
                      onClick={() => goSection('reports')}
                    >
                      <Flag size={16} /> <span>View Reports</span>
                    </button>
                    <button
                      type="button"
                      className="cc-adm-qbtn is-slate"
                      onClick={() => goSection('settings')}
                    >
                      <Settings size={16} /> <span>Platform Settings</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          ) : loading ? (
            <div className="cc-adm-loading">
              <div className="loading-spinner" />
              <span>Loading data...</span>
            </div>
          ) : section === 'ai-users' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head is-wrap">
                <h2>
                  <Bot size={19} className="is-orange" /> AI Users ({aiUsers.length})
                </h2>
                <div className="cc-adm-filter-bar">
                  <input
                    type="text"
                    className="cc-adm-input"
                    placeholder="Search AI name or @username..."
                    value={aiSearch}
                    onChange={(e) => {
                      setAiSearch(e.target.value);
                      setAiPage(1);
                    }}
                  />
                  <select
                    className="cc-adm-input is-sm"
                    value={aiDiffFilter}
                    onChange={(e) => {
                      setAiDiffFilter(e.target.value);
                      setAiPage(1);
                    }}
                  >
                    <option value="">All Levels</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                  <select
                    className="cc-adm-input is-sm"
                    value={aiStatusFilter}
                    onChange={(e) => {
                      setAiStatusFilter(e.target.value);
                      setAiPage(1);
                    }}
                  >
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                  <button
                    type="button"
                    className="cc-adm-btn-primary"
                    onClick={() => {
                      setAiForm({
                        displayName: '',
                        username: '',
                        avatarUrl: '',
                        description: '',
                        difficulty: 'Medium',
                        active: true,
                      });
                      setAiModal({ mode: 'create' });
                    }}
                  >
                    <Plus size={15} /> Create AI User
                  </button>
                </div>
              </div>

              {(() => {
                const q = aiSearch.trim().toLowerCase();
                const filteredAi = aiUsers.filter((a) => {
                  const matchText =
                    !q ||
                    String(a.displayName || '').toLowerCase().includes(q) ||
                    String(a.username || '').toLowerCase().includes(q);
                  const matchDiff =
                    !aiDiffFilter || String(a.difficulty || '').toLowerCase() === aiDiffFilter.toLowerCase();
                  const matchStatus =
                    !aiStatusFilter ||
                    (aiStatusFilter === 'active' ? a.active === true : a.active === false);
                  return matchText && matchDiff && matchStatus;
                });

                if (filteredAi.length === 0) {
                  return (
                    <div className="cc-adm-empty">
                      <Bot size={28} />
                      <span>
                        {aiUsers.length === 0
                          ? 'No AI competitors configured yet. Create one to populate fallback matchmaking!'
                          : 'No AI users match your filters.'}
                      </span>
                    </div>
                  );
                }

                return (
                  <>
                    <div className="cc-adm-ai-stats-4" style={{ marginBottom: '14px' }}>
                      <div>
                        <small>Total AI Users</small>
                        <strong>{Number(aiSummary?.total ?? aiUsers.length).toLocaleString()}</strong>
                      </div>
                      <div>
                        <small>Easy ({aiSummary?.activeEasy ?? aiUsers.filter((x) => x.active && String(x.difficulty).toLowerCase() === 'easy').length} active)</small>
                        <strong style={{ color: '#16a34a' }}>{Number(aiSummary?.easy ?? aiUsers.filter((x) => String(x.difficulty).toLowerCase() === 'easy').length).toLocaleString()}</strong>
                      </div>
                      <div>
                        <small>Medium ({aiSummary?.activeMedium ?? aiUsers.filter((x) => x.active && String(x.difficulty).toLowerCase() === 'medium').length} active)</small>
                        <strong style={{ color: '#d97706' }}>{Number(aiSummary?.medium ?? aiUsers.filter((x) => String(x.difficulty).toLowerCase() === 'medium').length).toLocaleString()}</strong>
                      </div>
                      <div>
                        <small>Hard ({aiSummary?.activeHard ?? aiUsers.filter((x) => x.active && String(x.difficulty).toLowerCase() === 'hard').length} active)</small>
                        <strong style={{ color: '#dc2626' }}>{Number(aiSummary?.hard ?? aiUsers.filter((x) => String(x.difficulty).toLowerCase() === 'hard').length).toLocaleString()}</strong>
                      </div>
                    </div>

                    <div className="cc-adm-table-wrap">
                    <table className="cc-adm-table">
                      <thead>
                        <tr>
                          <th>Profile</th>
                          <th>Username</th>
                          <th>Difficulty</th>
                          <th>Status</th>
                          <th>Battles</th>
                          <th>Wins</th>
                          <th>Losses</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const pageSize = 25;
                          const totalPages = Math.max(1, Math.ceil(filteredAi.length / pageSize));
                          const safePage = Math.min(aiPage, totalPages);
                          return filteredAi.slice((safePage - 1) * pageSize, safePage * pageSize);
                        })().map((a) => (
                          <tr key={a.id}>
                            <td>
                              <div className="cc-adm-user-cell">
                                <span
                                  className="cc-adm-mini-av cc-adm-av-img-wrap"
                                  style={{ background: avatarColor(a.username) }}
                                >
                                  {a.avatarUrl ? (
                                    <img src={a.avatarUrl} alt={a.displayName} className="cc-avatar-img" />
                                  ) : (
                                    String(a.displayName || a.username || 'A').charAt(0).toUpperCase()
                                  )}
                                </span>
                                <div>
                                  <strong>
                                    {a.displayName}{' '}
                                    <span className="cc-adm-ai-tag" title="Internal admin-only identifier">
                                      AI
                                    </span>
                                  </strong>
                                  {a.description && <small>{a.description}</small>}
                                </div>
                              </div>
                            </td>
                            <td>@{a.username}</td>
                            <td>{renderDifficultyPill(a.difficulty)}</td>
                            <td>
                              <span className={`cc-adm-status-chip ${a.active ? 'is-ok' : 'is-err'}`}>
                                {a.active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td>{a.battlesPlayed ?? 0}</td>
                            <td>{a.wins ?? 0}</td>
                            <td>{a.losses ?? 0}</td>
                            <td>
                              <div className="cc-adm-row-actions">
                                <button
                                  type="button"
                                  className="cc-adm-btn-ghost"
                                  onClick={async () => {
                                    setAiHistoryModal({ loading: true });
                                    try {
                                      const data = await adminRequest(`/ai-users/${a.id}/history`);
                                      setAiHistoryModal({ loading: false, data });
                                    } catch (err) {
                                      setAiHistoryModal(null);
                                      showToast(err.message, 'error');
                                    }
                                  }}
                                >
                                  History
                                </button>
                                <button
                                  type="button"
                                  className="cc-adm-btn-ghost"
                                  onClick={() => {
                                    setAiForm({
                                      displayName: a.displayName || '',
                                      username: a.username || '',
                                      avatarUrl: a.avatarUrl || '',
                                      description: a.description || '',
                                      difficulty: a.difficulty || 'Easy',
                                      active: a.active !== false,
                                    });
                                    setAiModal({ mode: 'edit', id: a.id });
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className={a.active ? 'cc-adm-btn-ghost' : 'cc-adm-btn-ok'}
                                  onClick={async () => {
                                    try {
                                      await adminRequest(`/ai-users/${a.id}/status`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({ active: !a.active }),
                                      });
                                      showToast(`${a.displayName} ${!a.active ? 'activated' : 'deactivated'}`);
                                      loadSection('ai-users');
                                    } catch (err) {
                                      showToast(err.message, 'error');
                                    }
                                  }}
                                >
                                  {a.active ? 'Deactivate' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  className="cc-adm-btn-danger"
                                  onClick={async () => {
                                    if (!window.confirm(`Delete AI competitor "${a.displayName}" (@${a.username})? Past battle records are preserved.`)) return;
                                    try {
                                      await adminRequest(`/ai-users/${a.id}`, { method: 'DELETE' });
                                      showToast('AI user deleted');
                                      loadSection('ai-users');
                                    } catch (err) {
                                      showToast(err.message, 'error');
                                    }
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>

                    {(() => {
                      const pageSize = 25;
                      const totalPages = Math.max(1, Math.ceil(filteredAi.length / pageSize));
                      const safePage = Math.min(aiPage, totalPages);
                      if (totalPages <= 1) return null;
                      return (
                        <div className="cc-adm-pager">
                          <span>
                            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredAi.length)} of {filteredAi.length.toLocaleString()}
                          </span>
                          <div className="cc-adm-row-actions">
                            <button
                              type="button"
                              className="cc-adm-btn-ghost"
                              disabled={safePage <= 1}
                              onClick={() => setAiPage((p) => Math.max(1, p - 1))}
                            >
                              Previous
                            </button>
                            <span className="cc-adm-pager-info">Page {safePage} / {totalPages}</span>
                            <button
                              type="button"
                              className="cc-adm-btn-ghost"
                              disabled={safePage >= totalPages}
                              onClick={() => setAiPage((p) => Math.min(totalPages, p + 1))}
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                );
              })()}
            </section>
          ) : section === 'users' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head is-wrap">
                <h2>
                  <Users size={19} className="is-orange" /> Users ({filteredUsers.length})
                </h2>
                <input
                  type="text"
                  className="cc-adm-input"
                  placeholder="Search by username, name, email, role..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>
              {filteredUsers.length === 0 ? (
                <div className="cc-adm-empty">No users match your search.</div>
              ) : (
                <div className="cc-adm-table-wrap">
                  <table className="cc-adm-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Role</th>
                        <th>Coins</th>
                        <th>Solved</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u) => {
                        const isBanned = u.banned || String(u.role || '').toUpperCase() === 'BANNED';
                        return (
                          <tr key={u.id}>
                            <td>
                              <div className="cc-adm-user-cell">
                                <span className="cc-adm-mini-av" style={{ background: avatarColor(u.username) }}>
                                  {String(u.displayName || u.username || 'U').charAt(0).toUpperCase()}
                                </span>
                                <div>
                                  <strong>{u.displayName || u.username}</strong>
                                  <small>
                                    @{u.username}
                                    {u.email ? ` · ${u.email}` : ''}
                                  </small>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`cc-adm-role-tag is-${String(u.role || 'USER').toLowerCase()}`}>
                                {u.role || 'USER'}
                              </span>
                            </td>
                            <td>{Number(u.coins ?? 0).toLocaleString()}</td>
                            <td>{Number(u.problemsSolved ?? 0).toLocaleString()}</td>
                            <td>
                              <div className="cc-adm-row-actions">
                                <button type="button" className="cc-adm-btn-ghost" onClick={() => openUserInspector(u.id)}>
                                  Details
                                </button>
                                <button
                                  type="button"
                                  className="cc-adm-btn-ghost"
                                  onClick={async () => {
                                    await adminRequest(`/users/${u.id}/reset-stats`, { method: 'POST' });
                                    showToast(`Reset stats for ${u.username}`);
                                    loadSection('users');
                                  }}
                                >
                                  Reset
                                </button>
                                {String(u.role || '').toUpperCase() !== 'ADMIN' && (
                                  <button
                                    type="button"
                                    className={isBanned ? 'cc-adm-btn-ok' : 'cc-adm-btn-danger'}
                                    onClick={async () => {
                                      await adminRequest(`/users/${u.id}/${isBanned ? 'unban' : 'ban'}`, { method: 'POST' });
                                      showToast(`${isBanned ? 'Unbanned' : 'Banned'} ${u.username}`);
                                      loadSection('users');
                                    }}
                                  >
                                    {isBanned ? 'Unban' : 'Ban'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : section === 'live-battles' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head">
                <h2>
                  <Swords size={19} className="is-orange" /> Live Battles ({liveBattles.length})
                </h2>
              </div>
              {liveBattles.length === 0 ? (
                <div className="cc-adm-empty">No live battles right now.</div>
              ) : (
                <div className="cc-adm-table-wrap">
                  <table className="cc-adm-table">
                    <thead>
                      <tr>
                        <th>Battle</th>
                        <th>Players</th>
                        <th>Problem</th>
                        <th>Difficulty</th>
                        <th>Elapsed</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {liveBattles.map((b) => (
                        <tr key={b.id}>
                          <td>#{b.id} ({b.mode || '1v1'})</td>
                          <td>
                            <strong>{b.player1}</strong> vs <strong>{b.player2}</strong>
                          </td>
                          <td>{b.problemName || 'Problem'}</td>
                          <td>{renderDifficultyPill(b.difficulty)}</td>
                          <td>{formatElapsed(b.elapsedSec)}</td>
                          <td>
                            <span className="cc-adm-live-pill">
                              <i /> {b.status || 'Live'}
                            </span>
                          </td>
                          <td>
                            <div className="cc-adm-row-actions">
                              <button type="button" className="cc-adm-btn-ghost" onClick={() => openBattleInspector(b.id)}>
                                View
                              </button>
                              <button
                                type="button"
                                className="cc-adm-btn-danger"
                                onClick={async () => {
                                  if (!window.confirm(`Force-end battle #${b.id}?`)) return;
                                  await adminRequest(`/live-battles/${b.id}/force-end`, { method: 'POST' });
                                  showToast(`Battle #${b.id} ended`);
                                  loadSection('live-battles');
                                }}
                              >
                                Force End
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : section === 'match-history' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head is-wrap">
                <h2>
                  <History size={19} className="is-orange" /> Battle History ({filteredMatches.length})
                </h2>
                <div className="cc-adm-filter-bar">
                  <select
                    className="cc-adm-input is-sm"
                    value={matchResultFilter}
                    onChange={(e) => setMatchResultFilter(e.target.value)}
                  >
                    <option value="">All Results</option>
                    <option value="Win">Wins</option>
                    <option value="Draw">Draws</option>
                  </select>
                  <input
                    type="text"
                    className="cc-adm-input"
                    placeholder="Search player, problem, #id..."
                    value={matchSearch}
                    onChange={(e) => setMatchSearch(e.target.value)}
                  />
                </div>
              </div>
              {filteredMatches.length === 0 ? (
                <div className="cc-adm-empty">No completed battles found.</div>
              ) : (
                <div className="cc-adm-table-wrap">
                  <table className="cc-adm-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Matchup</th>
                        <th>Problem</th>
                        <th>Winner</th>
                        <th>Duration</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMatches.slice(0, 100).map((m) => (
                        <tr key={m.id}>
                          <td>#{m.id}</td>
                          <td>
                            <strong>{m.player1}</strong> vs <strong>{m.player2}</strong>
                          </td>
                          <td>{m.problem || '-'}</td>
                          <td>{m.winner || 'Draw'}</td>
                          <td>{formatElapsed(m.durationSec)}</td>
                          <td>
                            <span className={`cc-adm-status-chip is-${String(m.status || '').toLowerCase()}`}>
                              {m.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : section === 'problems' ? (
            <div className="cc-adm-stack">
              <div className="cc-adm-card">
                <div className="cc-adm-card-head">
                  <h2>
                    <Code2 size={19} className="is-orange" /> Problems ({problems.length})
                  </h2>
                  <button
                    type="button"
                    className="cc-adm-btn-primary"
                    onClick={() => {
                      setEditingProbId(null);
                      setNewProb({
                        title: '',
                        difficulty: 'Easy',
                        points: 10,
                        tags: '',
                        description: '',
                        functionSignature: '',
                        starterCode: '',
                        expectedOutput: '',
                      });
                      setShowProbForm((v) => !v);
                    }}
                  >
                    <Plus size={16} /> {showProbForm ? 'Close Form' : 'Add New Problem'}
                  </button>
                </div>

                {showProbForm && (
                  <form className="cc-adm-inline-form" onSubmit={handleSaveProblem}>
                    <div className="cc-adm-form-grid-3">
                      <label>
                        <span>Title</span>
                        <input
                          className="cc-adm-input"
                          required
                          value={newProb.title}
                          onChange={(e) => setNewProb({ ...newProb, title: e.target.value })}
                          placeholder="e.g. Maximum Subarray"
                        />
                      </label>
                      <label>
                        <span>Difficulty</span>
                        <select
                          className="cc-adm-input"
                          value={newProb.difficulty}
                          onChange={(e) => setNewProb({ ...newProb, difficulty: e.target.value })}
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </label>
                      <label>
                        <span>Points</span>
                        <input
                          type="number"
                          className="cc-adm-input"
                          value={newProb.points}
                          onChange={(e) => setNewProb({ ...newProb, points: e.target.value })}
                        />
                      </label>
                    </div>
                    <div className="cc-adm-form-grid-2">
                      <label>
                        <span>Tags (comma-separated)</span>
                        <input
                          className="cc-adm-input"
                          placeholder="Arrays, DP"
                          value={newProb.tags}
                          onChange={(e) => setNewProb({ ...newProb, tags: e.target.value })}
                        />
                      </label>
                      <label>
                        <span>Function Signature</span>
                        <input
                          className="cc-adm-input"
                          placeholder="solve"
                          value={newProb.functionSignature}
                          onChange={(e) => setNewProb({ ...newProb, functionSignature: e.target.value })}
                        />
                      </label>
                    </div>
                    <label>
                      <span>Description</span>
                      <textarea
                        className="cc-adm-input"
                        rows={3}
                        required
                        value={newProb.description}
                        onChange={(e) => setNewProb({ ...newProb, description: e.target.value })}
                        placeholder="Describe the problem statement and constraints..."
                      />
                    </label>
                    <div className="cc-adm-form-actions">
                      <button type="submit" className="cc-adm-btn-primary">
                        {editingProbId ? 'Save Changes' : 'Create Problem'}
                      </button>
                      <button
                        type="button"
                        className="cc-adm-btn-ghost"
                        onClick={() => {
                          setShowProbForm(false);
                          setEditingProbId(null);
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {problems.length === 0 ? (
                  <div className="cc-adm-empty">No problems found.</div>
                ) : (
                  <div className="cc-adm-table-wrap">
                    <table className="cc-adm-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Title</th>
                          <th>Difficulty</th>
                          <th>Points</th>
                          <th>Tags</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {problems.map((p) => (
                          <tr key={p.id}>
                            <td>#{p.id}</td>
                            <td><strong>{p.title}</strong></td>
                            <td>{renderDifficultyPill(p.difficulty)}</td>
                            <td>{p.points} pts</td>
                            <td>{(p.tags || []).join(', ') || '-'}</td>
                            <td>
                              <div className="cc-adm-row-actions">
                                <button
                                  type="button"
                                  className="cc-adm-btn-ghost"
                                  onClick={() => {
                                    setEditingProbId(p.id);
                                    setNewProb({
                                      title: p.title || '',
                                      difficulty: p.difficulty || 'Easy',
                                      points: p.points ?? 10,
                                      tags: (p.tags || []).join(', '),
                                      description: p.description || '',
                                      functionSignature: p.functionSignature || '',
                                      starterCode: '',
                                      expectedOutput: '',
                                    });
                                    setShowProbForm(true);
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="cc-adm-btn-danger"
                                  onClick={async () => {
                                    if (!window.confirm(`Delete "${p.title}"?`)) return;
                                    await adminRequest(`/problems/${p.id}`, { method: 'DELETE' });
                                    showToast('Problem deleted');
                                    loadSection('problems');
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : section === 'events' ? (
            <div className="cc-adm-card">
              <div className="cc-adm-card-head">
                <h2>
                  <CalendarDays size={19} className="is-orange" /> Events &amp; Contests ({events.length})
                </h2>
                <button
                  type="button"
                  className="cc-adm-btn-primary"
                  onClick={() => setShowEventForm((v) => !v)}
                >
                  <Plus size={16} /> {showEventForm ? 'Close Form' : 'Create Contest'}
                </button>
              </div>

              {showEventForm && (
                <form className="cc-adm-inline-form" onSubmit={handleCreateEvent}>
                  <div className="cc-adm-form-grid-3">
                    <label>
                      <span>Event Title</span>
                      <input
                        className="cc-adm-input"
                        required
                        placeholder="Weekly Code Clash #12"
                        value={newEvent.title}
                        onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>Entry Fee (Coins)</span>
                      <input
                        type="number"
                        className="cc-adm-input"
                        value={newEvent.entryFee}
                        onChange={(e) => setNewEvent({ ...newEvent, entryFee: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>Max Participants</span>
                      <input
                        type="number"
                        className="cc-adm-input"
                        value={newEvent.maxParticipants}
                        onChange={(e) => setNewEvent({ ...newEvent, maxParticipants: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="cc-adm-form-grid-2">
                    <label>
                      <span>Bidding Start</span>
                      <input
                        type="datetime-local"
                        className="cc-adm-input"
                        required
                        value={newEvent.biddingStartTime}
                        onChange={(e) => setNewEvent({ ...newEvent, biddingStartTime: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>Contest Start</span>
                      <input
                        type="datetime-local"
                        className="cc-adm-input"
                        required
                        value={newEvent.contestStartTime}
                        onChange={(e) => setNewEvent({ ...newEvent, contestStartTime: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="cc-adm-form-grid-2">
                    <label>
                      <span>Duration (minutes)</span>
                      <input
                        type="number"
                        className="cc-adm-input"
                        value={newEvent.contestDuration}
                        onChange={(e) => setNewEvent({ ...newEvent, contestDuration: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>Problem IDs (comma-separated)</span>
                      <input
                        className="cc-adm-input"
                        placeholder="1, 2, 3"
                        value={newEvent.problemIds}
                        onChange={(e) => setNewEvent({ ...newEvent, problemIds: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="cc-adm-form-actions">
                    <button type="submit" className="cc-adm-btn-primary">Create Contest</button>
                    <button type="button" className="cc-adm-btn-ghost" onClick={() => setShowEventForm(false)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {events.length === 0 ? (
                <div className="cc-adm-empty">No events or contests scheduled.</div>
              ) : (
                <div className="cc-adm-table-wrap">
                  <table className="cc-adm-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Entry Fee</th>
                        <th>Max Players</th>
                        <th>Contest Start</th>
                        <th>Duration</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {events.map((ev) => (
                        <tr key={ev.id}>
                          <td><strong>{ev.title}</strong></td>
                          <td>{ev.entryFee} Coins</td>
                          <td>{ev.maxParticipants}</td>
                          <td>{ev.contestStartTime ? new Date(ev.contestStartTime).toLocaleString() : '-'}</td>
                          <td>{ev.contestDurationMinutes} min</td>
                          <td>
                            <button
                              type="button"
                              className="cc-adm-btn-danger"
                              onClick={async () => {
                                if (!window.confirm(`Delete "${ev.title}"?`)) return;
                                await adminRequest(`/events/${ev.id}`, { method: 'DELETE' });
                                showToast('Contest deleted');
                                loadSection('events');
                              }}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : section === 'leaderboard' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head">
                <h2>
                  <Trophy size={19} className="is-orange" /> Leaderboard ({leaderboard.length})
                </h2>
                <button
                  type="button"
                  className="cc-adm-btn-danger"
                  onClick={async () => {
                    if (!window.confirm('Reset coins to 0 for all users?')) return;
                    await adminRequest('/leaderboard/reset', { method: 'POST' });
                    showToast('Leaderboard reset');
                    loadSection('leaderboard');
                  }}
                >
                  Reset Leaderboard
                </button>
              </div>
              {leaderboard.length === 0 ? (
                <div className="cc-adm-empty">No ranked players yet.</div>
              ) : (
                <div className="cc-adm-table-wrap">
                  <table className="cc-adm-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Player</th>
                        <th>Coins</th>
                        <th>Wins</th>
                        <th>Battles</th>
                        <th>Solved</th>
                        <th>Adjust Coins</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((u) => (
                        <tr key={u.id}>
                          <td><strong>#{u.rank}</strong></td>
                          <td>{u.name}</td>
                          <td>{Number(u.coins ?? 0).toLocaleString()}</td>
                          <td>{u.battleWins ?? 0}</td>
                          <td>{u.battlesAttended ?? 0}</td>
                          <td>{u.problemsSolved ?? 0}</td>
                          <td>
                            <div className="cc-adm-row-actions">
                              <button
                                type="button"
                                className="cc-adm-btn-ok"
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
                                className="cc-adm-btn-ghost"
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
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : section === 'analytics' ? (
            <div className="cc-adm-stack">
              <div className="cc-adm-card">
                <div className="cc-adm-card-head">
                  <h2>
                    <BarChart3 size={19} className="is-orange" /> Platform Analytics ({rangeLabel})
                  </h2>
                  <div className="cc-adm-pill-tabs">
                    {ACTIVITY_TABS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={activityTab === t.id ? 'is-active' : ''}
                        onClick={() => setActivityTab(t.id)}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
                <ActivitySplineChart
                  data={activeSeries}
                  unitLabel={activeTabMeta.unit}
                  accent={activeTabMeta.accent}
                />
              </div>

              <div className="cc-adm-analytics-grid">
                <div className="cc-adm-card">
                  <div className="cc-adm-card-head">
                    <h2>Problems by Difficulty</h2>
                  </div>
                  <div className="cc-adm-meter-list">
                    {Object.entries(charts.problemsByDifficulty || {}).map(([diff, count]) => {
                      const total = Math.max(1, Number(stats.totalProblems || 1));
                      const pct = Math.round((Number(count) / total) * 100);
                      return (
                        <div key={diff} className="cc-adm-meter-row">
                          <div>
                            <strong>{diff}</strong>
                            <span>{count} ({pct}%)</span>
                          </div>
                          <div className="cc-adm-meter-track">
                            <i className={`is-${diff.toLowerCase()}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="cc-adm-card">
                  <div className="cc-adm-card-head">
                    <h2>Submissions by Status</h2>
                  </div>
                  {Object.keys(charts.submissionsByStatus || {}).length === 0 ? (
                    <div className="cc-adm-empty">No submissions recorded yet.</div>
                  ) : (
                    <div className="cc-adm-meter-list">
                      {Object.entries(charts.submissionsByStatus || {}).map(([st, count]) => {
                        const total = Math.max(1, Number(stats.totalSubmissions || 1));
                        const pct = Math.round((Number(count) / total) * 100);
                        return (
                          <div key={st} className="cc-adm-meter-row">
                            <div>
                              <strong>{st}</strong>
                              <span>{count} ({pct}%)</span>
                            </div>
                            <div className="cc-adm-meter-track">
                              <i className={st.includes('ACCEPT') || st.includes('PASS') ? 'is-easy' : 'is-hard'} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="cc-adm-card">
                  <div className="cc-adm-card-head">
                    <h2>Users by Role</h2>
                  </div>
                  <RoleDonutChart slices={roleSlices} total={stats.totalUsers ?? 0} />
                </div>
              </div>
            </div>
          ) : section === 'activities' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head">
                <h2>
                  <Zap size={19} fill="#FF7900" color="#FF7900" /> All Recent Activities ({activities.length})
                </h2>
              </div>
              {activities.length === 0 ? (
                <div className="cc-adm-empty">No activity logs found.</div>
              ) : (
                <div className="cc-adm-act-list">
                  {activities.map((item) => {
                    const { Icon, cls } = renderActivityIcon(item.type);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="cc-adm-act-row"
                        onClick={() => goSection(item.targetSection || 'dashboard')}
                      >
                        <span className={`cc-adm-act-ico ${cls}`}>
                          <Icon size={16} />
                        </span>
                        <div className="cc-adm-act-copy">
                          <strong>{item.title}</strong>
                          <span>{item.description}</span>
                        </div>
                        <time title={item.timestamp}>{formatRelativeTime(item.timestamp)}</time>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ) : section === 'submissions' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head is-wrap">
                <h2>
                  <FileCode2 size={19} className="is-orange" /> Submissions ({submissions.length})
                </h2>
                <select
                  className="cc-adm-input is-sm"
                  value={subStatusFilter}
                  onChange={(e) => setSubStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="PASSED">Passed</option>
                  <option value="WRONG_ANSWER">Wrong Answer</option>
                  <option value="RUNTIME_ERROR">Runtime Error</option>
                  <option value="TIME_LIMIT_EXCEEDED">Time Limit</option>
                </select>
              </div>
              {submissions.length === 0 ? (
                <div className="cc-adm-empty">No submissions found.</div>
              ) : (
                <div className="cc-adm-table-wrap">
                  <table className="cc-adm-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th>Problem</th>
                        <th>Status</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.slice(0, 100).map((s) => (
                        <tr key={s.id}>
                          <td>#{s.id}</td>
                          <td>{s.user}</td>
                          <td>{s.problem}</td>
                          <td>
                            <span
                              className={`cc-adm-status-chip ${
                                String(s.status).toUpperCase().includes('ACCEPT') ||
                                String(s.status).toUpperCase().includes('PASS')
                                  ? 'is-ok'
                                  : 'is-err'
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td>{formatRelativeTime(s.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : section === 'reports' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head">
                <h2>
                  <Flag size={19} className="is-orange" /> Flagged Submissions &amp; Error Logs ({reports.length})
                </h2>
                {reports.length > 0 && (
                  <button
                    type="button"
                    className="cc-adm-btn-danger"
                    onClick={async () => {
                      if (!window.confirm('Clear all failed submission error logs?')) return;
                      await adminRequest('/errors/clear', { method: 'POST' });
                      showToast('Cleared error logs');
                      loadSection('reports');
                    }}
                  >
                    Clear All
                  </button>
                )}
              </div>
              {reports.length === 0 ? (
                <div className="cc-adm-empty">No flagged submissions or error reports right now.</div>
              ) : (
                <div className="cc-adm-table-wrap">
                  <table className="cc-adm-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>User</th>
                        <th>Problem</th>
                        <th>Details</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.slice(0, 80).map((r) => (
                        <tr key={r.id}>
                          <td><span className="cc-adm-status-chip is-err">{r.type}</span></td>
                          <td>{r.user}</td>
                          <td>{r.problem}</td>
                          <td className="cc-adm-msg-cell">{r.message || '-'}</td>
                          <td>{formatRelativeTime(r.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : section === 'bans' ? (
            <section className="cc-adm-card">
              <div className="cc-adm-card-head">
                <h2>
                  <Ban size={19} className="is-orange" /> Banned Accounts ({bannedUsers.length})
                </h2>
              </div>
              {bannedUsers.length === 0 ? (
                <div className="cc-adm-empty">No accounts are currently banned.</div>
              ) : (
                <div className="cc-adm-table-wrap">
                  <table className="cc-adm-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Email</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bannedUsers.map((u) => (
                        <tr key={u.id}>
                          <td><strong>{u.displayName || u.username}</strong> (@{u.username})</td>
                          <td>{u.email || '-'}</td>
                          <td>
                            <button
                              type="button"
                              className="cc-adm-btn-ok"
                              onClick={async () => {
                                await adminRequest(`/users/${u.id}/unban`, { method: 'POST' });
                                showToast(`Unbanned ${u.username}`);
                                loadSection('bans');
                              }}
                            >
                              Unban
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : section === 'settings' && settings ? (
            <section className="cc-adm-card cc-adm-stack">
              <div className="cc-adm-card-head">
                <h2>
                  <Settings size={19} className="is-orange" /> Platform Settings
                </h2>
                <button type="button" className="cc-adm-btn-ghost" onClick={() => setPwModalOpen(true)}>
                  <KeyRound size={15} /> Change Admin Password
                </button>
              </div>

              <div className="cc-adm-settings-grid">
                <label className="cc-adm-toggle">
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
                <label className="cc-adm-toggle">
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
                <label className="cc-adm-toggle">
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
                <label className="cc-adm-toggle">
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
                {['easy', 'medium', 'hard'].map((d) => {
                  const key = `${d}Enabled`;
                  return (
                    <label key={d} className="cc-adm-toggle">
                      <input
                        type="checkbox"
                        checked={settings.battle?.[key] !== false}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            battle: { ...settings.battle, [key]: e.target.checked },
                          })
                        }
                      />
                      <span>Enable {d.charAt(0).toUpperCase() + d.slice(1)} Arena</span>
                    </label>
                  );
                })}
              </div>

              {languages.length > 0 && (
                <div>
                  <h3 className="cc-adm-subhead">Supported Languages</h3>
                  <div className="cc-adm-lang-row">
                    {languages.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        className={l.enabled ? 'cc-adm-btn-primary' : 'cc-adm-btn-ghost'}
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
                <button type="button" className="cc-adm-btn-primary" onClick={handleSaveSettings}>
                  Save Settings
                </button>
              </div>
            </section>
          ) : null}
        </main>
      </div>

      {/* Read-Only Battle Inspector Modal */}
      {battleModal && (
        <div className="cc-adm-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setBattleModal(null)}>
          <div className="cc-adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-adm-modal-head">
              <h3>Battle Details (Read-Only)</h3>
              <button type="button" className="cc-adm-modal-close" onClick={() => setBattleModal(null)}>
                <X size={18} />
              </button>
            </div>
            {battleModal.loading ? (
              <div className="cc-adm-loading"><div className="loading-spinner" /></div>
            ) : (
              <div className="cc-adm-modal-body">
                <div className="cc-adm-detail-grid">
                  <div><small>Battle ID</small><strong>#{battleModal.data.id}</strong></div>
                  <div><small>Problem</small><strong>{battleModal.data.problemName}</strong></div>
                  <div><small>Difficulty</small>{renderDifficultyPill(battleModal.data.difficulty)}</div>
                  <div><small>Status</small><strong>{battleModal.data.status}</strong></div>
                  <div><small>Type</small><strong>{battleModal.data.opponentType}</strong></div>
                  <div><small>Elapsed</small><strong><Clock size={12} /> {formatElapsed(battleModal.data.elapsedSec)}</strong></div>
                </div>
                <h4>Participants</h4>
                <div className="cc-adm-modal-parts">
                  {(battleModal.data.participants || []).map((p, i) => (
                    <div key={i} className="cc-adm-part-row">
                      <span><strong>{p.name}</strong> ({p.participantType})</span>
                      <span className={`cc-adm-status-chip ${p.submitted ? (p.isCorrect ? 'is-ok' : 'is-err') : ''}`}>
                        {p.submitted ? (p.isCorrect ? 'Passed' : 'Submitted') : 'Coding'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* User Details Inspector Modal */}
      {userModal && (
        <div className="cc-adm-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setUserModal(null)}>
          <div className="cc-adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-adm-modal-head">
              <h3>User Details</h3>
              <button type="button" className="cc-adm-modal-close" onClick={() => setUserModal(null)}>
                <X size={18} />
              </button>
            </div>
            {userModal.loading ? (
              <div className="cc-adm-loading"><div className="loading-spinner" /></div>
            ) : (
              <div className="cc-adm-modal-body">
                <div className="cc-adm-detail-grid">
                  <div><small>Display Name</small><strong>{userModal.data.user?.displayName}</strong></div>
                  <div><small>Username</small><strong>@{userModal.data.user?.username}</strong></div>
                  <div><small>Email</small><strong>{userModal.data.user?.email}</strong></div>
                  <div><small>Role</small><strong>{userModal.data.user?.role}</strong></div>
                  <div><small>Coins</small><strong>{userModal.data.user?.coins}</strong></div>
                  <div><small>Human Win Rate</small><strong>{userModal.data.stats?.winRate}</strong></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit AI User Modal */}
      {aiModal && (
        <div className="cc-adm-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setAiModal(null)}>
          <form
            className="cc-adm-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              setAiSaving(true);
              try {
                if (aiModal.mode === 'edit') {
                  await adminRequest(`/ai-users/${aiModal.id}`, {
                    method: 'PUT',
                    body: JSON.stringify(aiForm),
                  });
                  showToast('AI user updated');
                } else {
                  await adminRequest('/ai-users', {
                    method: 'POST',
                    body: JSON.stringify(aiForm),
                  });
                  showToast('AI user created');
                }
                setAiModal(null);
                loadSection('ai-users');
              } catch (err) {
                showToast(err.message, 'error');
              } finally {
                setAiSaving(false);
              }
            }}
          >
            <div className="cc-adm-modal-head">
              <h3>{aiModal.mode === 'edit' ? 'Edit AI User' : 'Create AI User'}</h3>
              <button type="button" className="cc-adm-modal-close" onClick={() => setAiModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="cc-adm-modal-body cc-adm-stack">
              <div className="cc-adm-ai-avatar-row">
                <span
                  className="cc-adm-ai-avatar-preview"
                  style={{ background: avatarColor(aiForm.username || aiForm.displayName || 'A') }}
                >
                  {aiForm.avatarUrl ? (
                    <img src={aiForm.avatarUrl} alt="Avatar preview" className="cc-avatar-img" />
                  ) : (
                    String(aiForm.displayName || aiForm.username || 'A').charAt(0).toUpperCase()
                  )}
                </span>
                <div className="cc-adm-ai-avatar-controls">
                  <label className="cc-adm-btn-ghost cc-adm-upload-btn">
                    Upload Avatar
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      hidden
                      onChange={(ev) => {
                        const file = ev.target.files?.[0];
                        if (!file) return;
                        if (file.size > 500 * 1024) {
                          showToast('Image must be under 500KB', 'error');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => setAiForm((f) => ({ ...f, avatarUrl: String(reader.result || '') }));
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {aiForm.avatarUrl && (
                    <button
                      type="button"
                      className="cc-adm-btn-danger"
                      onClick={() => setAiForm((f) => ({ ...f, avatarUrl: '' }))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="cc-adm-form-grid-2">
                <label>
                  <span>Display Name</span>
                  <input
                    required
                    maxLength={60}
                    className="cc-adm-input"
                    placeholder="Arjun Kumar"
                    value={aiForm.displayName}
                    onChange={(e) => setAiForm({ ...aiForm, displayName: e.target.value })}
                  />
                </label>
                <label>
                  <span>Username</span>
                  <input
                    required
                    minLength={3}
                    maxLength={50}
                    className="cc-adm-input"
                    placeholder="arjun_kumar"
                    value={aiForm.username}
                    onChange={(e) => setAiForm({ ...aiForm, username: e.target.value })}
                  />
                </label>
              </div>

              <div className="cc-adm-form-grid-2">
                <label>
                  <span>Difficulty</span>
                  <select
                    className="cc-adm-input"
                    value={aiForm.difficulty}
                    onChange={(e) => setAiForm({ ...aiForm, difficulty: e.target.value })}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </label>
                <label>
                  <span>Status</span>
                  <select
                    className="cc-adm-input"
                    value={aiForm.active ? 'active' : 'inactive'}
                    onChange={(e) => setAiForm({ ...aiForm, active: e.target.value === 'active' })}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
              </div>

              <label>
                <span>Avatar Image URL (optional)</span>
                <input
                  className="cc-adm-input"
                  placeholder="https://... or upload an image above"
                  value={aiForm.avatarUrl.startsWith('data:') ? '' : aiForm.avatarUrl}
                  onChange={(e) => setAiForm({ ...aiForm, avatarUrl: e.target.value })}
                />
              </label>

              <label>
                <span>Description (optional, admin-only)</span>
                <textarea
                  rows={2}
                  className="cc-adm-input"
                  placeholder="Notes about this competitor profile..."
                  value={aiForm.description}
                  onChange={(e) => setAiForm({ ...aiForm, description: e.target.value })}
                />
              </label>

              <div className="cc-adm-form-actions">
                <button type="submit" className="cc-adm-btn-primary" disabled={aiSaving}>
                  {aiSaving ? 'Saving...' : aiModal.mode === 'edit' ? 'Save Changes' : 'Create AI User'}
                </button>
                <button type="button" className="cc-adm-btn-ghost" onClick={() => setAiModal(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* AI Battle History & Stats Modal */}
      {aiHistoryModal && (
        <div className="cc-adm-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setAiHistoryModal(null)}>
          <div className="cc-adm-modal cc-adm-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="cc-adm-modal-head">
              <h3>
                {aiHistoryModal.loading
                  ? 'Loading AI Battle History...'
                  : `${aiHistoryModal.data.aiUser?.displayName} (@${aiHistoryModal.data.aiUser?.username}) — History`}
              </h3>
              <button type="button" className="cc-adm-modal-close" onClick={() => setAiHistoryModal(null)}>
                <X size={18} />
              </button>
            </div>
            {aiHistoryModal.loading ? (
              <div className="cc-adm-loading"><div className="loading-spinner" /></div>
            ) : (
              <div className="cc-adm-modal-body cc-adm-stack">
                <div className="cc-adm-ai-stats-4">
                  <div><small>Battles Played</small><strong>{aiHistoryModal.data.stats?.battlesPlayed ?? 0}</strong></div>
                  <div><small>Wins</small><strong>{aiHistoryModal.data.stats?.wins ?? 0}</strong></div>
                  <div><small>Losses</small><strong>{aiHistoryModal.data.stats?.losses ?? 0}</strong></div>
                  <div><small>Win Rate</small><strong>{aiHistoryModal.data.stats?.winRate ?? 0}%</strong></div>
                </div>
                {(aiHistoryModal.data.history || []).length === 0 ? (
                  <div className="cc-adm-empty">This AI competitor has not played any battles yet.</div>
                ) : (
                  <div className="cc-adm-table-wrap">
                    <table className="cc-adm-table">
                      <thead>
                        <tr>
                          <th>Battle</th>
                          <th>Opponent</th>
                          <th>Problem</th>
                          <th>Result</th>
                          <th>Duration</th>
                        </tr>
                      </thead>
                      <tbody>
                        {aiHistoryModal.data.history.map((h) => (
                          <tr key={h.battleId}>
                            <td>#{h.battleId}</td>
                            <td>{h.opponent}</td>
                            <td>{h.problem}</td>
                            <td>
                              <span
                                className={`cc-adm-status-chip ${
                                  h.result === 'WON' ? 'is-ok' : h.result === 'LOST' ? 'is-err' : ''
                                }`}
                              >
                                {h.result}
                              </span>
                            </td>
                            <td>{formatElapsed(h.durationSec)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Change Admin Password Modal */}
      {pwModalOpen && (
        <div className="cc-adm-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPwModalOpen(false)}>
          <form className="cc-adm-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleChangeAdminPassword}>
            <div className="cc-adm-modal-head">
              <h3>Change Admin Password</h3>
              <button type="button" className="cc-adm-modal-close" onClick={() => setPwModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="cc-adm-modal-body cc-adm-stack">
              <label>
                <span>Current Password</span>
                <input
                  type="password"
                  required
                  className="cc-adm-input"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                />
              </label>
              <label>
                <span>New Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="cc-adm-input"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                />
              </label>
              <div className="cc-adm-form-actions">
                <button type="submit" className="cc-adm-btn-primary" disabled={pwSaving}>
                  {pwSaving ? 'Saving...' : 'Update Password'}
                </button>
                <button type="button" className="cc-adm-btn-ghost" onClick={() => setPwModalOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
