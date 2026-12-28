import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  Code2,
  Crown,
  Info,
  Layers,
  Search,
  SearchX,
  Star,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';

const TIME_FILTERS = [
  { key: 'all', label: 'All Time' },
  { key: 'month', label: 'This Month' },
  { key: 'week', label: 'This Week' },
];

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #1d3a8a 0%, #0f1f5c 100%)',
  'linear-gradient(135deg, #6d28d9 0%, #4c1d95 100%)',
  'linear-gradient(135deg, #854d0e 0%, #573307 100%)',
  'linear-gradient(135deg, #0369a1 0%, #075985 100%)',
  'linear-gradient(135deg, #4d7c0f 0%, #365314 100%)',
  'linear-gradient(135deg, #b91c1c 0%, #7f1d1d 100%)',
  'linear-gradient(135deg, #0d9488 0%, #115e59 100%)',
  'linear-gradient(135deg, #be123c 0%, #881337 100%)',
  'linear-gradient(135deg, #9d174d 0%, #701a75 100%)',
  'linear-gradient(135deg, #0f766e 0%, #134e4a 100%)',
];

function computeLevel(u) {
  const solved = u.problemsSolved || 0;
  const wins = u.battleWins || 0;
  const attended = u.battlesAttended || 0;
  const losses = Math.max(0, attended - wins);
  const totalXp = solved * 100 + wins * 50 + losses * 10;
  return Math.max(1, Math.floor(totalXp / 250) + 1);
}

function rankUsers(list) {
  return (Array.isArray(list) ? list : [])
    .map((u) => ({
      ...u,
      score: (u.totalCoins || 0) * 2 + (u.battleWins || 0) * 2 + (u.battlesAttended || 0),
      level: computeLevel(u),
      department: u.department || api.getDepartment(u.username),
    }))
    .sort((a, b) => b.score - a.score)
    .map((u, i) => ({ ...u, rank: i + 1 }));
}

function getAvatarGradient(username = '', index = 0) {
  let hash = index;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

function getLevelTierClass(rank, level) {
  if (rank === 1) return 'cc-lbx-lvl-gold';
  if (rank === 2) return 'cc-lbx-lvl-silver';
  if (rank === 3) return 'cc-lbx-lvl-bronze';
  if (level >= 4) return 'cc-lbx-lvl-indigo';
  if (level === 3) return 'cc-lbx-lvl-amber';
  if (level === 2) return 'cc-lbx-lvl-lavender';
  return 'cc-lbx-lvl-coral';
}

function HeroMiniTrophy() {
  return (
    <svg className="cc-lbx-title-trophy" width="52" height="52" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="lbxMiniCup" x1="12" y1="8" x2="52" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF08A" />
          <stop offset="48%" stopColor="#FFB300" />
          <stop offset="100%" stopColor="#E66A00" />
        </linearGradient>
        <linearGradient id="lbxMiniHandle" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE166" />
          <stop offset="100%" stopColor="#E67A00" />
        </linearGradient>
      </defs>
      <path
        d="M17 16H9.5C7 16 6 20 7.2 24.5C8.5 29.5 12.8 32 18 32"
        stroke="url(#lbxMiniHandle)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M47 16H54.5C57 16 58 20 56.8 24.5C55.5 29.5 51.2 32 46 32"
        stroke="url(#lbxMiniHandle)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M16 12H48V27C48 36.8 40.8 44 32 44C23.2 44 16 36.8 16 27V12Z"
        fill="url(#lbxMiniCup)"
      />
      <path d="M22 16H27C27 27 28 35 30 39C24 36 22 27 22 16Z" fill="#FFFFFF" fillOpacity="0.45" />
      <ellipse cx="32" cy="12" rx="16" ry="3.6" fill="#FFE675" />
      <ellipse cx="32" cy="12" rx="12.5" ry="2.2" fill="#D97400" fillOpacity="0.65" />
      <rect x="28" y="43" width="8" height="8.5" rx="1.5" fill="#F59E0B" />
      <rect x="19" y="51" width="26" height="6.5" rx="3.2" fill="#E67A00" />
      <rect x="22" y="52.2" width="20" height="2" rx="1" fill="#FFD666" fillOpacity="0.65" />
    </svg>
  );
}

function CoinBadgeIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="cc-lbx-coin-svg">
      <circle cx="12" cy="12" r="10.5" fill="#FFC928" stroke="#E59200" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="7.5" fill="#FFD859" stroke="#F59E0B" strokeWidth="1" />
      <path d="M12 7.6V16.4M14.3 9.7C14.3 8.9 13.3 8.4 12 8.4C10.7 8.4 9.7 9 9.7 9.9C9.7 10.9 10.7 11.4 12 11.7C13.3 12 14.3 12.5 14.3 13.6C14.3 14.6 13.3 15.2 12 15.2C10.6 15.2 9.6 14.6 9.6 13.8" stroke="#B45309" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function BattlesStackIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="cc-lbx-stack-svg">
      <rect x="2.5" y="6.5" width="9" height="12" rx="2" transform="rotate(-8 2.5 6.5)" fill="#22C55E" />
      <rect x="8.5" y="4.5" width="9" height="13" rx="2" transform="rotate(4 8.5 4.5)" fill="#3B82F6" />
      <rect x="13" y="6" width="8.5" height="12.5" rx="2" transform="rotate(10 13 6)" fill="#A855F7" />
      <rect x="14.5" y="8.5" width="4.5" height="1.6" rx="0.8" transform="rotate(10 14.5 8.5)" fill="#FFFFFF" fillOpacity="0.65" />
    </svg>
  );
}

function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <span className="cc-lbx-rank-top cc-lbx-rank-gold" aria-label="Rank 1">
        <span className="cc-lbx-crown-chip">
          <svg width="28" height="24" viewBox="0 0 32 26" fill="none" aria-hidden="true">
            <path
              d="M3 21L5.5 7L12 13L16 4L20 13L26.5 7L29 21C29 22.7 27.7 24 26 24H6C4.3 24 3 22.7 3 21Z"
              fill="#FFB300"
              stroke="#E58B00"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <text x="16" y="20.2" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900">1</text>
          </svg>
        </span>
        <span className="cc-lbx-rank-digit">1</span>
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="cc-lbx-rank-top cc-lbx-rank-silver" aria-label="Rank 2">
        <span className="cc-lbx-crown-chip">
          <svg width="28" height="24" viewBox="0 0 32 26" fill="none" aria-hidden="true">
            <path
              d="M3 21L5.5 7L12 13L16 4L20 13L26.5 7L29 21C29 22.7 27.7 24 26 24H6C4.3 24 3 22.7 3 21Z"
              fill="#94A3B8"
              stroke="#64748B"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <text x="16" y="20.2" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900">2</text>
          </svg>
        </span>
        <span className="cc-lbx-rank-digit">2</span>
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="cc-lbx-rank-top cc-lbx-rank-bronze" aria-label="Rank 3">
        <span className="cc-lbx-crown-chip">
          <svg width="28" height="24" viewBox="0 0 32 26" fill="none" aria-hidden="true">
            <path
              d="M3 21L5.5 7L12 13L16 4L20 13L26.5 7L29 21C29 22.7 27.7 24 26 24H6C4.3 24 3 22.7 3 21Z"
              fill="#D97706"
              stroke="#B45309"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <text x="16" y="20.2" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900">3</text>
          </svg>
        </span>
        <span className="cc-lbx-rank-digit">3</span>
      </span>
    );
  }
  return <span className="cc-lbx-rank-num">{rank}</span>;
}

function PlayerAvatar({ user, index, size = 40 }) {
  const [imgFailed, setImgFailed] = useState(false);
  const label = user?.displayName || user?.username || 'U';
  const initial = label.trim().charAt(0).toUpperCase();
  const showImg = Boolean(user?.avatarUrl) && !imgFailed;

  return (
    <span
      className="cc-lbx-avatar"
      style={{
        width: size,
        height: size,
        background: showImg ? 'transparent' : getAvatarGradient(user?.username || '', index),
      }}
    >
      {showImg ? (
        <img
          src={user.avatarUrl}
          alt={label}
          className="cc-avatar-img"
          onError={() => setImgFailed(true)}
        />
      ) : (
        initial
      )}
    </span>
  );
}

export default function LeaderboardPage() {
  const [ranked, setRanked] = useState(() => {
    const cached = api.peekCache('/leaderboard');
    return Array.isArray(cached) ? rankUsers(cached) : [];
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [loading, setLoading] = useState(() => !api.peekCache('/leaderboard'));
  const [error, setError] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const filterRef = useRef(null);

  const loadLeaderboard = useCallback(async () => {
    if (!api.peekCache('/leaderboard')) setLoading(true);
    setError(false);
    try {
      const list = await api.getLeaderboard();
      setRanked(rankUsers(list));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setFilterOpen(false);
        setSelectedUser(null);
      }
    };
    document.addEventListener('click', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('click', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const stats = useMemo(() => {
    let problemsSolved = 0;
    let battlesPlayed = 0;
    let rewardsEarned = 0;
    for (const u of ranked) {
      problemsSolved += u.problemsSolved || 0;
      battlesPlayed += u.battlesAttended || 0;
      rewardsEarned += u.totalCoins || 0;
    }
    return {
      totalCoders: ranked.length,
      problemsSolved,
      battlesPlayed,
      rewardsEarned,
    };
  }, [ranked]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return ranked;
    return ranked.filter((u) => {
      const username = (u.username || '').toLowerCase();
      const displayName = (u.displayName || '').toLowerCase();
      const dept = (u.department || '').toLowerCase();
      const section = (u.section || '').toLowerCase();
      return (
        username.includes(q) ||
        displayName.includes(q) ||
        dept.includes(q) ||
        section.includes(q)
      );
    });
  }, [ranked, searchQuery]);

  const activeFilterObj = TIME_FILTERS.find((f) => f.key === timeFilter) || TIME_FILTERS[0];
  const showStatDash = loading && ranked.length === 0;

  const statCards = [
    {
      key: 'coders',
      label: 'Total Coders',
      value: showStatDash ? '—' : stats.totalCoders.toLocaleString(),
      icon: Users,
      variant: 'purple',
      hint: 'Total ranked coders',
    },
    {
      key: 'problems',
      label: 'Problems Solved',
      value: showStatDash ? '—' : stats.problemsSolved.toLocaleString(),
      icon: Code2,
      variant: 'orange',
      hint: 'Cumulative problems solved across ranked coders',
    },
    {
      key: 'battles',
      label: 'Battles Played',
      value: showStatDash ? '—' : stats.battlesPlayed.toLocaleString(),
      icon: Trophy,
      variant: 'gold',
      hint: 'Cumulative battle appearances across ranked coders',
    },
    {
      key: 'rewards',
      label: 'Rewards Earned',
      value: showStatDash ? '—' : stats.rewardsEarned.toLocaleString(),
      icon: Star,
      variant: 'amber',
      hint: 'Total coins earned across ranked coders',
    },
  ];

  const modalPlayed = selectedUser?.battlesAttended || 0;
  const modalWon = selectedUser?.battleWins || 0;
  const modalWinRate = modalPlayed > 0 ? Math.round((modalWon / modalPlayed) * 100) : 0;

  return (
    <div className="cc-lbx-page">
      {/* Decorative Pastel Background Waves */}
      <div className="cc-lbx-wave-top" aria-hidden="true">
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path
            d="M0 110 C220 185, 420 20, 740 115 C1010 195, 1210 60, 1440 120 L1440 240 L0 240 Z"
            fill="url(#lbxWaveTopGrad)"
          />
          <defs>
            <linearGradient id="lbxWaveTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#efe8ff" stopOpacity="0.9" />
              <stop offset="48%" stopColor="#fff1e8" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#ede6ff" stopOpacity="0.88" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <Navbar activePage="leaderboard" />

      <main className="page-content cc-lbx-main">
        <PageContainer className="cc-lbx-container">
          {/* Hero Section */}
          <header className="cc-lbx-hero">
            <div className="cc-lbx-hero-left">
              <div className="cc-lbx-title-row">
                <span className="cc-lbx-hero-icon-wrap">
                  <HeroMiniTrophy />
                </span>
                <div>
                  <h1 className="cc-lbx-title">
                    Global <span>Leaderboard</span>
                  </h1>
                  <p className="cc-lbx-subtitle">Top coders ranked by coins, wins, and battles.</p>
                  <div className="cc-lbx-accent-bar" />
                </div>
              </div>
            </div>

            <div className="cc-lbx-hero-art">
              <img
                src="/images/leaderboard-trophy-podium.svg"
                alt="Golden championship trophy on a 1st, 2nd, and 3rd place winner podium"
                className="cc-lbx-podium-img"
              />
            </div>
          </header>

          {/* Search & Time Filter Controls */}
          <div className="cc-lbx-controls">
            <div className="cc-lbx-search-wrap">
              <Search size={18} className="cc-lbx-search-icon" aria-hidden="true" />
              <input
                type="text"
                className="cc-lbx-search-input"
                placeholder="Search coder, college, or username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search coder, college, or username"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="cc-lbx-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className={`cc-lbx-filter-wrap ${filterOpen ? 'open' : ''}`} ref={filterRef}>
              <button
                type="button"
                className="cc-lbx-filter-btn"
                aria-haspopup="listbox"
                aria-expanded={filterOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  setFilterOpen((open) => !open);
                }}
              >
                <Calendar size={16} aria-hidden="true" />
                <span>{activeFilterObj.label}</span>
                <ChevronDown size={16} className="cc-lbx-filter-chevron" aria-hidden="true" />
              </button>

              {filterOpen && (
                <div className="cc-lbx-filter-menu" role="listbox" aria-label="Leaderboard timeframe">
                  {TIME_FILTERS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      role="option"
                      aria-selected={timeFilter === opt.key}
                      className={`cc-lbx-filter-option ${timeFilter === opt.key ? 'active' : ''}`}
                      onClick={() => {
                        setTimeFilter(opt.key);
                        setFilterOpen(false);
                      }}
                    >
                      <span>{opt.label}</span>
                      {timeFilter === opt.key && <Check size={15} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {timeFilter !== 'all' && (
            <div className="cc-lbx-filter-notice" role="status">
              <Info size={16} aria-hidden="true" />
              <span>
                Periodic <strong>{activeFilterObj.label}</strong> snapshots aren&apos;t tracked separately by the server yet — showing live <strong>All Time</strong> rankings.
              </span>
              <button type="button" className="cc-lbx-notice-reset" onClick={() => setTimeFilter('all')}>
                Reset
              </button>
            </div>
          )}

          {/* 4 Statistics Cards */}
          <section className="cc-lbx-stats-grid" aria-label="Leaderboard statistics">
            {statCards.map((card, i) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.key}
                  className={`cc-lbx-stat-card cc-lbx-stat-${card.variant}`}
                  style={{ animationDelay: `${i * 55}ms` }}
                  title={card.hint}
                >
                  <div className="cc-lbx-stat-icon">
                    <Icon size={24} strokeWidth={2.2} aria-hidden="true" />
                  </div>
                  <div className="cc-lbx-stat-meta">
                    <strong className="cc-lbx-stat-val">{error && ranked.length === 0 ? '—' : card.value}</strong>
                    <span className="cc-lbx-stat-lbl">{card.label}</span>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Leaderboard Table Card */}
          <section className="cc-lbx-table-card" aria-label="Global rankings">
            {loading && ranked.length === 0 ? (
              <div className="cc-lbx-skeleton-list" aria-busy="true" aria-label="Loading rankings">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="cc-lbx-skeleton-row">
                    <span className="cc-lbx-skel cc-lbx-skel-rank" />
                    <span className="cc-lbx-skel cc-lbx-skel-avatar" />
                    <span className="cc-lbx-skel cc-lbx-skel-name" />
                    <span className="cc-lbx-skel cc-lbx-skel-stat" />
                    <span className="cc-lbx-skel cc-lbx-skel-stat" />
                    <span className="cc-lbx-skel cc-lbx-skel-stat" />
                    <span className="cc-lbx-skel cc-lbx-skel-pill" />
                  </div>
                ))}
              </div>
            ) : error && ranked.length === 0 ? (
              <div className="cc-lbx-state">
                <span className="cc-lbx-state-icon is-error">
                  <AlertCircle size={28} />
                </span>
                <h3>Could not load leaderboard</h3>
                <p>Please check your connection and try again.</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={loadLeaderboard}>
                  Retry
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="cc-lbx-state">
                <span className="cc-lbx-state-icon">
                  {searchQuery ? <SearchX size={28} /> : <Users size={28} />}
                </span>
                <h3>{searchQuery ? 'No matching coders found' : 'No ranked coders yet'}</h3>
                <p>
                  {searchQuery
                    ? `No coder matches "${searchQuery}". Try another name, handle, or college.`
                    : 'Rankings will appear here once coders start competing.'}
                </p>
                {searchQuery && (
                  <button
                    type="button"
                    className="cc-lbx-notice-reset"
                    onClick={() => setSearchQuery('')}
                  >
                    Clear Search
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Desktop & Tablet Table */}
                <div className="cc-lbx-table-scroll">
                  <table className="cc-lbx-table">
                    <thead>
                      <tr>
                        <th className="col-rank">#</th>
                        <th className="col-coder">CODER</th>
                        <th className="col-stat">
                          <span className="cc-lbx-th-inner">
                            <CoinBadgeIcon size={16} />
                            <span>COINS</span>
                          </span>
                        </th>
                        <th className="col-stat">
                          <span className="cc-lbx-th-inner">
                            <Swords size={15} className="cc-lbx-th-swords" aria-hidden="true" />
                            <span>WINS</span>
                          </span>
                        </th>
                        <th className="col-stat">
                          <span className="cc-lbx-th-inner">
                            <BattlesStackIcon size={16} />
                            <span>BATTLES</span>
                          </span>
                        </th>
                        <th className="col-level">
                          <span className="cc-lbx-th-inner">
                            <Star size={15} className="cc-lbx-th-star" fill="#FFB300" stroke="#E58B00" aria-hidden="true" />
                            <span>LEVEL</span>
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((u, idx) => {
                        const rank = u.rank;
                        const rowTier =
                          rank === 1
                            ? 'cc-lbx-row-gold'
                            : rank === 2
                            ? 'cc-lbx-row-silver'
                            : rank === 3
                            ? 'cc-lbx-row-bronze'
                            : '';
                        const lvlClass = getLevelTierClass(rank, u.level);

                        return (
                          <tr
                            key={u.username}
                            className={`cc-lbx-row ${rowTier}`}
                            style={{ animationDelay: `${Math.min(idx, 12) * 32}ms` }}
                            onClick={() => setSelectedUser(u)}
                          >
                            <td className="col-rank">
                              <RankBadge rank={rank} />
                            </td>
                            <td className="col-coder">
                              <div className="cc-lbx-coder-cell">
                                <PlayerAvatar user={u} index={idx} size={42} />
                                <div className="cc-lbx-coder-info">
                                  <span className="cc-lbx-coder-name">{u.displayName || u.username}</span>
                                  <span className="cc-lbx-coder-handle">
                                    @{u.username}
                                    {u.department ? ` · ${u.department}` : ''}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="col-stat">
                              <span className="cc-lbx-metric">
                                <CoinBadgeIcon size={19} />
                                <span>{(u.totalCoins || 0).toLocaleString()}</span>
                              </span>
                            </td>
                            <td className="col-stat">
                              <span className="cc-lbx-metric">
                                <Swords size={17} className="cc-lbx-win-icon" aria-hidden="true" />
                                <span>{u.battleWins || 0}</span>
                              </span>
                            </td>
                            <td className="col-stat">
                              <span className="cc-lbx-metric">
                                <BattlesStackIcon size={18} />
                                <span>{u.battlesAttended || 0}</span>
                              </span>
                            </td>
                            <td className="col-level">
                              <span className={`cc-lbx-lvl-pill ${lvlClass}`}>
                                {rank === 1 && <Crown size={14} strokeWidth={2.4} aria-hidden="true" />}
                                <span>LVL {u.level}</span>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Ranking Cards */}
                <div className="cc-lbx-mobile-list">
                  {filtered.map((u, idx) => {
                    const rank = u.rank;
                    const cardTier =
                      rank === 1
                        ? 'cc-lbx-mcard-gold'
                        : rank === 2
                        ? 'cc-lbx-mcard-silver'
                        : rank === 3
                        ? 'cc-lbx-mcard-bronze'
                        : '';
                    const lvlClass = getLevelTierClass(rank, u.level);

                    return (
                      <button
                        key={u.username}
                        type="button"
                        className={`cc-lbx-mcard ${cardTier}`}
                        onClick={() => setSelectedUser(u)}
                      >
                        <div className="cc-lbx-mcard-top">
                          <div className="cc-lbx-mcard-left">
                            <RankBadge rank={rank} />
                            <PlayerAvatar user={u} index={idx} size={38} />
                            <div className="cc-lbx-coder-info">
                              <span className="cc-lbx-coder-name">{u.displayName || u.username}</span>
                              <span className="cc-lbx-coder-handle">
                                @{u.username}
                                {u.department ? ` · ${u.department}` : ''}
                              </span>
                            </div>
                          </div>
                          <span className={`cc-lbx-lvl-pill ${lvlClass}`}>
                            {rank === 1 && <Crown size={12} strokeWidth={2.4} aria-hidden="true" />}
                            <span>LVL {u.level}</span>
                          </span>
                        </div>

                        <div className="cc-lbx-mcard-stats">
                          <div className="cc-lbx-mstat">
                            <CoinBadgeIcon size={15} />
                            <strong>{(u.totalCoins || 0).toLocaleString()}</strong>
                            <span>Coins</span>
                          </div>
                          <div className="cc-lbx-mstat">
                            <Swords size={14} className="cc-lbx-win-icon" aria-hidden="true" />
                            <strong>{u.battleWins || 0}</strong>
                            <span>Wins</span>
                          </div>
                          <div className="cc-lbx-mstat">
                            <Layers size={14} className="cc-lbx-layers-icon" aria-hidden="true" />
                            <strong>{u.battlesAttended || 0}</strong>
                            <span>Battles</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </PageContainer>
      </main>

      {/* Bottom Pastel Wave Accent */}
      <div className="cc-lbx-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 160" preserveAspectRatio="none">
          <path
            d="M0 95 C240 20, 480 145, 760 72 C1040 0, 1260 115, 1440 48 L1440 160 L0 160 Z"
            fill="url(#lbxWaveBotA)"
          />
          <path
            d="M0 120 C280 55, 520 155, 860 92 C1160 36, 1320 118, 1440 76 L1440 160 L0 160 Z"
            fill="url(#lbxWaveBotB)"
          />
          <defs>
            <linearGradient id="lbxWaveBotA" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffbc75" stopOpacity="0.6" />
              <stop offset="46%" stopColor="#e8d8ff" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#ffc78a" stopOpacity="0.64" />
            </linearGradient>
            <linearGradient id="lbxWaveBotB" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffaa5c" stopOpacity="0.72" />
              <stop offset="52%" stopColor="#fff0e3" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ff9b3d" stopOpacity="0.76" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Player Profile Preview Modal */}
      {selectedUser && (
        <div className="cc-lbx-modal-overlay" role="dialog" aria-modal="true" onClick={() => setSelectedUser(null)}>
          <div className="cc-lbx-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-lbx-modal-head">
              <div className="cc-lbx-modal-user">
                <PlayerAvatar user={selectedUser} index={selectedUser.rank - 1} size={50} />
                <div>
                  <h3>{selectedUser.displayName || selectedUser.username}</h3>
                  <p>
                    @{selectedUser.username}
                    {selectedUser.department ? ` · ${selectedUser.department}` : ''}
                    {selectedUser.section ? ` · Sec ${selectedUser.section}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="cc-lbx-modal-close"
                aria-label="Close profile modal"
                onClick={() => setSelectedUser(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="cc-lbx-modal-grid">
              <div className="cc-lbx-modal-stat">
                <span>Rank</span>
                <strong className="is-orange">#{selectedUser.rank}</strong>
              </div>
              <div className="cc-lbx-modal-stat">
                <span>Level</span>
                <strong>LVL {selectedUser.level}</strong>
              </div>
              <div className="cc-lbx-modal-stat">
                <span>Coins</span>
                <strong>{(selectedUser.totalCoins || 0).toLocaleString()}</strong>
              </div>
              <div className="cc-lbx-modal-stat">
                <span>Solved</span>
                <strong>{selectedUser.problemsSolved || 0}</strong>
              </div>
              <div className="cc-lbx-modal-stat">
                <span>Battles Played</span>
                <strong>{modalPlayed}</strong>
              </div>
              <div className="cc-lbx-modal-stat">
                <span>Battles Won</span>
                <strong className="is-green">{modalWon}</strong>
              </div>
            </div>

            <div className="cc-lbx-winrate">
              <div className="cc-lbx-winrate-head">
                <span>Win Rate</span>
                <strong>{modalWinRate}%</strong>
              </div>
              <div className="cc-lbx-winrate-track">
                <div className="cc-lbx-winrate-fill" style={{ width: `${modalWinRate}%` }} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
