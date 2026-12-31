import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CalendarDays,
  Camera,
  Check,
  Clock,
  Code2,
  Coins,
  Crown,
  Flame,
  Gift,
  Home,
  Lightbulb,
  Lock,
  Mail,
  Minus,
  Pencil,
  Settings,
  Smartphone,
  Star,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CHECKIN_COOLDOWN_MS = 12 * 60 * 60 * 1000;
const CLAIM_SOUND_URL = 'https://www.myinstants.com/media/sounds/coin-mario.mp3';
const AVAILABLE_SKILLS = [
  { key: 'DSA', color: 'pink' },
  { key: 'Java', color: 'purple' },
  { key: 'Python', color: 'blue' },
  { key: 'Spring Boot', color: 'lavender' },
  { key: 'React', color: 'sky' },
  { key: 'AI/ML', color: 'indigo' },
];

function formatActivityDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatMemberSince(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTimer(ms) {
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const mins = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((ms % (1000 * 60)) / 1000);
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function sanitizeActivityReason(reason) {
  return String(reason || '')
    .replace(/\bAI Battle\b/gi, 'Battle')
    .replace(/AI submission failed/gi, 'Opponent submission failed')
    .replace(/\bAI Opponent(?:\s*\([^)]*\))?/gi, 'Opponent')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeCheckInStreak(transactions, lastCheckIn) {
  const days = new Set();
  const toDayKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (lastCheckIn) {
    const d = new Date(lastCheckIn);
    if (!Number.isNaN(d.getTime())) days.add(toDayKey(d));
  }
  if (Array.isArray(transactions)) {
    for (const tx of transactions) {
      if (tx?.reason && /check.?in/i.test(tx.reason) && tx.createdAt) {
        const d = new Date(tx.createdAt);
        if (!Number.isNaN(d.getTime())) days.add(toDayKey(d));
      }
    }
  }
  if (days.size === 0) return 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!days.has(toDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(toDayKey(cursor))) return 0;
  }
  let streak = 0;
  while (days.has(toDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function CoinsStackGlyph({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <ellipse cx="14" cy="20" rx="9" ry="4" fill="#F59E0B" />
      <ellipse cx="14" cy="18.2" rx="9" ry="3.8" fill="#FBBF24" />
      <ellipse cx="14" cy="14.5" rx="9" ry="3.8" fill="#F59E0B" />
      <ellipse cx="14" cy="12.7" rx="9" ry="3.8" fill="#FCD34D" />
      <ellipse cx="14" cy="9" rx="9" ry="3.8" fill="#F59E0B" />
      <ellipse cx="14" cy="7.5" rx="9" ry="3.6" fill="#FDE68A" stroke="#F59E0B" strokeWidth="1" />
    </svg>
  );
}

function BattlesStackGlyph({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="3" y="8" width="10.5" height="14" rx="2.2" transform="rotate(-9 3 8)" fill="#22C55E" />
      <rect x="9.5" y="5.5" width="10.5" height="15" rx="2.2" transform="rotate(4 9.5 5.5)" fill="#3B82F6" />
      <rect x="14.8" y="7.5" width="9.8" height="14" rx="2.2" transform="rotate(10 14.8 7.5)" fill="#A855F7" />
      <rect x="16.5" y="10.5" width="5" height="1.8" rx="0.9" transform="rotate(10 16.5 10.5)" fill="#FFFFFF" fillOpacity="0.65" />
    </svg>
  );
}

function HexBadge({ color, icon: Icon, unlocked }) {
  return (
    <span className={`cc-prx-hex is-${color} ${unlocked ? 'is-unlocked' : 'is-locked'}`}>
      <Icon size={24} strokeWidth={2.2} aria-hidden="true" />
    </span>
  );
}

export default function ProfilePage() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(() => api.peekCache('/users/me'));
  const [dash, setDash] = useState(() => api.peekCache('/users/dashboard'));
  const [transactions, setTransactions] = useState(() => api.peekCache('/users/coins/history') || []);
  const [historyLoading, setHistoryLoading] = useState(() => !api.peekCache('/users/coins/history'));
  const [historyError, setHistoryError] = useState(false);

  const [activeTab, setActiveTab] = useState('overview');
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Local editable skills preferences (persisted in localStorage per user)
  const [editingSkills, setEditingSkills] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState([]);

  // Edit Profile Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editMobileNumber, setEditMobileNumber] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [editError, setEditError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Modal
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Check-in Timer
  const [remainingMs, setRemainingMs] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!profile?.username) return;
    try {
      const saved = localStorage.getItem(`cc_skills_${profile.username}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setSelectedSkills(parsed);
      } else {
        setSelectedSkills([]);
      }
    } catch {}
  }, [profile?.username]);

  const toggleSkill = (skillKey) => {
    setSelectedSkills((prev) => {
      const next = prev.includes(skillKey) ? prev.filter((s) => s !== skillKey) : [...prev, skillKey];
      if (profile?.username) {
        try {
          localStorage.setItem(`cc_skills_${profile.username}`, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  };

  const loadProfileData = useCallback(async () => {
    const [profRes, dashRes, histRes] = await Promise.allSettled([
      api.getProfile(),
      api.getDashboard(),
      api.getCoinHistory(),
    ]);

    if (profRes.status === 'fulfilled') {
      const u = profRes.value;
      setProfile(u);
      setAvatarFailed(false);
      if (u.lastCheckIn) {
        const diff = Date.now() - new Date(u.lastCheckIn).getTime();
        setRemainingMs(Math.max(0, CHECKIN_COOLDOWN_MS - diff));
      } else {
        setRemainingMs(0);
      }
    }

    if (dashRes.status === 'fulfilled') {
      setDash(dashRes.value);
    }

    if (histRes.status === 'fulfilled') {
      setTransactions(Array.isArray(histRes.value) ? histRes.value : []);
      setHistoryError(false);
    } else {
      setHistoryError(true);
    }
    setHistoryLoading(false);
  }, []);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setEditModalOpen(false);
        setPasswordModalOpen(false);
      }
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, []);

  useEffect(() => {
    if (remainingMs <= 0) return;
    const interval = setInterval(() => {
      setRemainingMs((prev) => Math.max(0, prev - 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [remainingMs > 0]);

  const handleClaimCheckIn = async () => {
    setClaiming(true);
    try {
      await api.checkIn();
      try {
        const audio = new Audio(CLAIM_SOUND_URL);
        audio.volume = 0.5;
        audio.play().catch(() => {});
      } catch {}
      showToast('Daily check-in claimed! +30 Coins');
      await loadProfileData();
    } catch (err) {
      showToast(err.message || 'Failed to claim check-in', 'error');
    } finally {
      setClaiming(false);
    }
  };

  const openEditModal = () => {
    setEditUsername(profile?.username || '');
    setEditEmail(profile?.email || '');
    setEditMobileNumber(profile?.mobileNumber || '');
    setEditAvatarUrl(profile?.avatarUrl || '');
    setEditError('');
    setEditModalOpen(true);
  };

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setEditError('Please choose a PNG, JPG, WEBP, or GIF image');
      return;
    }
    if (file.size > 500 * 1024) {
      setEditError('Profile picture must be under 500KB');
      return;
    }
    setEditError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const nextUsername = editUsername.trim();
    const nextEmail = editEmail.trim();
    const cleanedMobile = editMobileNumber.trim().replace(/[\s()-]/g, '');

    if (nextUsername.length < 3 || nextUsername.length > 50 || !/^[a-zA-Z0-9_@.-]+$/.test(nextUsername)) {
      setEditError('Username must be 3-50 characters (letters, numbers, _, @, ., -)');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      setEditError('Please enter a valid email address');
      return;
    }
    if (cleanedMobile && !/^\+?[0-9]{10,15}$/.test(cleanedMobile)) {
      setEditError('Please enter a valid 10 to 15 digit mobile number');
      return;
    }

    setSavingProfile(true);
    setEditError('');
    try {
      const res = await api.updateProfile({
        username: nextUsername,
        email: nextEmail,
        mobileNumber: cleanedMobile,
        avatarUrl: editAvatarUrl,
      });
      updateUser({
        username: res.username || nextUsername,
        displayName: res.displayName || profile?.displayName || nextUsername,
        avatarUrl: res.avatarUrl || null,
      });
      await loadProfileData();
      setEditModalOpen(false);
      showToast('Profile updated successfully!');
    } catch (err) {
      setEditError(err.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill all fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      return;
    }

    setUpdatingPassword(true);
    setPasswordError('');
    try {
      await api.changePassword(currentPassword, newPassword);
      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully!');
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const displayLabel = profile?.displayName?.trim() || profile?.username || '...';
  const initials = displayLabel !== '...' ? displayLabel.substring(0, 2).toUpperCase() : '--';
  const studentYear = api.getStudentYear(profile?.username);
  const department = api.getDepartment(profile?.username);
  const memberSince = formatMemberSince(profile?.createdAt);

  const totalCoins = dash?.totalCoins ?? profile?.coins ?? 0;
  const wins = dash?.wins ?? 0;
  const totalBattles = dash?.totalBattles ?? 0;
  const losses = dash?.losses ?? 0;
  const winRate = dash?.winRate ?? 0;
  const problemsSolved = dash?.problemsSolved ?? 0;
  const level = dash?.level ?? 1;
  const currentLevelXp = dash?.currentLevelXp ?? 0;
  const nextLevelXp = dash?.nextLevelXp ?? 250;
  const xpProgressPercent = Math.min(100, Math.max(0, dash?.xpProgressPercent ?? 0));
  const xpToNext = Math.max(0, nextLevelXp - currentLevelXp);
  const globalRank = dash?.userRank != null ? `#${dash.userRank.toLocaleString()}` : '—';
  const totalPlayers = dash?.totalUsers ?? null;
  const canClaim = remainingMs <= 0 && !claiming;

  const streakDays = useMemo(
    () => computeCheckInStreak(transactions, profile?.lastCheckIn),
    [transactions, profile?.lastCheckIn]
  );

  const achievements = [
    {
      id: 'daily-streak',
      icon: CalendarDays,
      color: 'purple',
      title: 'Daily Streak',
      desc: 'Check-in regularly',
      unlocked: Boolean(profile?.lastCheckIn),
      progress: profile?.lastCheckIn ? '1/1' : '0/1',
    },
    {
      id: 'first-win',
      icon: Swords,
      color: 'orange',
      title: 'First Win',
      desc: 'Win your first battle',
      unlocked: wins >= 1,
      progress: `${Math.min(wins, 1)}/1`,
    },
    {
      id: 'team-player',
      icon: Users,
      color: 'violet',
      title: 'Team Player',
      desc: 'Play a coding battle',
      unlocked: totalBattles >= 1,
      progress: `${Math.min(totalBattles, 1)}/1`,
    },
    {
      id: 'problem-solver',
      icon: Lightbulb,
      color: 'green',
      title: 'Problem Solver',
      desc: 'Solve 3+ problems',
      unlocked: problemsSolved >= 3,
      progress: `${Math.min(problemsSolved, 3)}/3`,
    },
    {
      id: 'coin-collector',
      icon: Coins,
      color: 'amber',
      title: 'Coin Collector',
      desc: 'Hold 100+ coins',
      unlocked: totalCoins >= 100,
      progress: `${Math.min(totalCoins, 100)}/100`,
    },
    {
      id: 'arena-veteran',
      icon: Trophy,
      color: 'gold',
      title: 'Arena Veteran',
      desc: 'Reach Level 3+',
      unlocked: level >= 3,
      progress: `LVL ${level}/3`,
    },
  ];

  const tabs = [
    { key: 'overview', label: 'Overview', icon: Home },
    { key: 'stats', label: 'Stats', icon: BarChart3 },
    { key: 'activity', label: 'Activity', icon: Activity },
    { key: 'achievements', label: 'Achievements', icon: Trophy },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  const displayedSkills = editingSkills
    ? AVAILABLE_SKILLS
    : selectedSkills.length > 0
    ? AVAILABLE_SKILLS.filter((s) => selectedSkills.includes(s.key))
    : AVAILABLE_SKILLS;

  const renderActivityRow = (item, idx) => {
    const isPositive = item.amount >= 0;
    return (
      <article key={item.id || idx} className="cc-prx-act-row">
        <div className="cc-prx-act-left">
          <span className={`cc-prx-act-badge ${isPositive ? 'is-pos' : 'is-neg'}`}>
            {isPositive ? <Check size={15} strokeWidth={2.6} aria-hidden="true" /> : <Minus size={15} strokeWidth={2.6} aria-hidden="true" />}
          </span>
          <div className="cc-prx-act-meta">
            <strong>{sanitizeActivityReason(item.reason)}</strong>
            <time>{formatActivityDate(item.createdAt)}</time>
          </div>
        </div>
        <span className={`cc-prx-act-amt ${isPositive ? 'is-pos' : 'is-neg'}`}>
          {isPositive ? '+' : ''}
          {item.amount} Coins
        </span>
      </article>
    );
  };

  return (
    <div className="cc-prx-page">
      {/* Decorative Pastel Top Wave */}
      <div className="cc-prx-wave-top" aria-hidden="true">
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path
            d="M0 100 C240 215, 520 55, 860 150 C1140 220, 1320 75, 1440 120 L1440 240 L0 240 Z"
            fill="url(#prxWaveTopGrad)"
          />
          <defs>
            <linearGradient id="prxWaveTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#efe7ff" stopOpacity="0.88" />
              <stop offset="52%" stopColor="#fff2e6" stopOpacity="0.84" />
              <stop offset="100%" stopColor="#e8dcff" stopOpacity="0.9" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <Navbar activePage="profile" />

      <main className="page-content cc-prx-main">
        <PageContainer className="cc-prx-container">
          {toast && (
            <div className={`cc-prx-toast ${toast.type === 'error' ? 'is-error' : 'is-success'}`} role="status">
              <span>{toast.text}</span>
              <button type="button" onClick={() => setToast(null)} aria-label="Dismiss message">
                <X size={14} />
              </button>
            </div>
          )}

          {/* Profile Hero Banner */}
          <header className="cc-prx-hero">
            <div className="cc-prx-hero-left">
              <div className="cc-prx-avatar-wrap">
                <div className="cc-prx-avatar-ring">
                  <div className="cc-prx-avatar">
                    {profile?.avatarUrl && !avatarFailed ? (
                      <img
                        src={profile.avatarUrl}
                        alt={displayLabel}
                        className="cc-avatar-img"
                        onError={() => setAvatarFailed(true)}
                      />
                    ) : (
                      <span>{initials}</span>
                    )}
                  </div>
                </div>
                <span className="cc-prx-online-dot" title="Online" aria-hidden="true" />
              </div>

              <div className="cc-prx-identity">
                <div className="cc-prx-name-row">
                  <h1>{displayLabel}</h1>
                  <BadgeCheck size={22} className="cc-prx-verified" fill="#7C3AED" color="#FFFFFF" aria-hidden="true" />
                </div>

                <div className="cc-prx-contact-row">
                  <Mail size={14} className="is-purple" aria-hidden="true" />
                  <span>{profile?.email || '...'}</span>
                  {profile?.username && (
                    <>
                      <span className="cc-prx-sep">|</span>
                      <span className="cc-prx-handle">@{profile.username}</span>
                    </>
                  )}
                </div>

                <div className="cc-prx-contact-row">
                  <Smartphone size={14} className="is-indigo" aria-hidden="true" />
                  {profile?.mobileNumber ? (
                    <span>{profile.mobileNumber}</span>
                  ) : (
                    <button type="button" className="cc-prx-add-mobile" onClick={openEditModal}>
                      Add mobile number
                    </button>
                  )}
                </div>

                <div className="cc-prx-badges">
                  <span className="cc-prx-badge is-gold">
                    <Crown size={13} aria-hidden="true" />
                    <span>{profile?.role === 'ADMIN' ? 'ADMIN' : 'PRO MEMBER'}</span>
                  </span>
                  <span className="cc-prx-badge is-lvl">
                    <Star size={13} fill="#F59E0B" color="#D97706" aria-hidden="true" />
                    <span>LVL {level}</span>
                  </span>
                  {studentYear && <span className="cc-prx-badge is-meta">{studentYear}</span>}
                  {department && <span className="cc-prx-badge is-meta">{department}</span>}
                </div>

                <div className="cc-prx-actions">
                  <button type="button" className="cc-prx-btn-edit" onClick={openEditModal}>
                    <Pencil size={15} aria-hidden="true" />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    type="button"
                    className="cc-prx-btn-pass"
                    onClick={() => {
                      setPasswordError('');
                      setPasswordModalOpen(true);
                    }}
                  >
                    <Lock size={15} aria-hidden="true" />
                    <span>Change Password</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="cc-prx-hero-art">
              <img
                src="/images/profile-hero-coder.png"
                alt="3D developer coding on a laptop with floating code card, trophy, and brackets"
                className="cc-prx-hero-img"
              />
            </div>
          </header>

          {/* 5 Profile Navigation Tabs */}
          <nav className="cc-prx-tabs" role="tablist" aria-label="Profile sections">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  className={`cc-prx-tab ${activeTab === tab.key ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="cc-prx-overview">
              {/* Row 1: 4 Stats + Player Progression */}
              <div className="cc-prx-top-row">
                <section className="cc-prx-stats-grid" aria-label="Player statistics">
                  <article className="cc-prx-stat-card is-amber">
                    <CoinsStackGlyph size={30} />
                    <strong>{totalCoins.toLocaleString()}</strong>
                    <span>Coins</span>
                  </article>
                  <article className="cc-prx-stat-card is-purple">
                    <Swords size={28} strokeWidth={2.2} className="ic-purple" aria-hidden="true" />
                    <strong>{wins}</strong>
                    <span>Wins</span>
                  </article>
                  <article className="cc-prx-stat-card is-blue">
                    <BattlesStackGlyph size={30} />
                    <strong>{totalBattles}</strong>
                    <span>Battles</span>
                  </article>
                  <article className="cc-prx-stat-card is-cream">
                    <Star size={28} fill="#FACC15" color="#E59A00" aria-hidden="true" />
                    <strong>LVL {level}</strong>
                    <span>Player Level</span>
                  </article>
                </section>

                <section className="cc-prx-card cc-prx-prog-card" aria-label="Player progression">
                  <div className="cc-prx-card-head">
                    <h2>
                      <BarChart3 size={20} className="is-orange" aria-hidden="true" />
                      <span>Player Progression</span>
                    </h2>
                    <span className="cc-prx-lvl-pill">LVL {level}</span>
                  </div>
                  <div
                    className="cc-prx-xp-track"
                    role="progressbar"
                    aria-valuenow={xpProgressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="cc-prx-xp-fill" style={{ width: `${xpProgressPercent}%` }} />
                  </div>
                  <div className="cc-prx-xp-meta">
                    <strong>
                      {currentLevelXp.toLocaleString()} XP / {nextLevelXp.toLocaleString()} XP
                    </strong>
                    <span>
                      {xpToNext.toLocaleString()} XP to Level {level + 1}
                    </span>
                  </div>
                </section>
              </div>

              {/* Row 2: Daily Check-in + Current Streak + Global Rank */}
              <div className="cc-prx-mid-row">
                <section className="cc-prx-card cc-prx-checkin-card" aria-label="Daily Check-in">
                  <div className="cc-prx-checkin-left">
                    <span className="cc-prx-checkin-icon">
                      <CalendarDays size={24} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>Daily Check-in</h3>
                      <p>Claim 30 coins every 12 hours</p>
                    </div>
                  </div>
                  <div className="cc-prx-checkin-right">
                    <span className={`cc-prx-status-pill ${remainingMs > 0 ? 'is-claimed' : 'is-avail'}`}>
                      <Clock size={14} aria-hidden="true" />
                      <span>
                        {remainingMs > 0 ? formatTimer(remainingMs) : 'Available Now'}
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={!canClaim}
                      onClick={handleClaimCheckIn}
                      className="cc-prx-claim-btn"
                    >
                      {remainingMs > 0 ? <Check size={16} aria-hidden="true" /> : <Gift size={16} aria-hidden="true" />}
                      <span>{claiming ? 'Claiming...' : remainingMs > 0 ? 'Claimed' : 'Claim Now'}</span>
                    </button>
                  </div>
                </section>

                <div className="cc-prx-mini-pair">
                  <section className="cc-prx-mini-card is-streak" aria-label="Current Streak">
                    <div className="cc-prx-mini-head">
                      <Flame size={22} fill="#FFA726" color="#EA580C" aria-hidden="true" />
                      <span>Current Streak</span>
                    </div>
                    <strong>
                      {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
                    </strong>
                  </section>

                  <section className="cc-prx-mini-card is-rank" aria-label="Global Rank">
                    <div className="cc-prx-mini-head">
                      <Trophy size={22} fill="#FBBF24" color="#D97706" aria-hidden="true" />
                      <span>Global Rank</span>
                    </div>
                    <strong>{globalRank}</strong>
                    {totalPlayers != null && (
                      <small>of {totalPlayers.toLocaleString()} players</small>
                    )}
                  </section>
                </div>
              </div>

              {/* Row 3: Recent Activity + Achievements + Skills & Member Since */}
              <div className="cc-prx-bot-row">
                <section className="cc-prx-card" aria-label="Recent Activity">
                  <div className="cc-prx-card-head">
                    <h2>
                      <Zap size={19} fill="#FACC15" color="#E59A00" aria-hidden="true" />
                      <span>Recent Activity</span>
                    </h2>
                    <button
                      type="button"
                      className="cc-prx-see-all"
                      onClick={() => setActiveTab('activity')}
                    >
                      See All <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </div>

                  {historyLoading ? (
                    <div className="cc-prx-state">
                      <div className="loading-spinner" />
                    </div>
                  ) : historyError ? (
                    <div className="cc-prx-state">Failed to load recent activity.</div>
                  ) : transactions.length === 0 ? (
                    <div className="cc-prx-state">No recent activity yet.</div>
                  ) : (
                    <div className="cc-prx-act-list">{transactions.slice(0, 3).map(renderActivityRow)}</div>
                  )}
                </section>

                <section className="cc-prx-card" aria-label="Achievements preview">
                  <div className="cc-prx-card-head">
                    <h2>
                      <Trophy size={19} fill="#FBBF24" color="#D97706" aria-hidden="true" />
                      <span>Achievements</span>
                    </h2>
                    <button
                      type="button"
                      className="cc-prx-see-all"
                      onClick={() => setActiveTab('achievements')}
                    >
                      See All <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="cc-prx-ach-grid-3">
                    {achievements.slice(0, 3).map((ach) => (
                      <article
                        key={ach.id}
                        className={`cc-prx-ach-item ${ach.unlocked ? 'is-unlocked' : 'is-locked'}`}
                      >
                        <HexBadge color={ach.color} icon={ach.icon} unlocked={ach.unlocked} />
                        <strong>{ach.title}</strong>
                        <span>{ach.desc}</span>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="cc-prx-card cc-prx-skills-card" aria-label="Skills and membership">
                  <div className="cc-prx-card-head">
                    <h2>
                      <Code2 size={19} className="is-purple" aria-hidden="true" />
                      <span>Skills / Interests</span>
                    </h2>
                    <button
                      type="button"
                      className="cc-prx-see-all"
                      onClick={() => setEditingSkills((v) => !v)}
                    >
                      {editingSkills ? 'Done' : 'Edit'}
                    </button>
                  </div>

                  <div className="cc-prx-skills-list">
                    {displayedSkills.map((sk) => {
                      const active = selectedSkills.includes(sk.key);
                      return (
                        <button
                          key={sk.key}
                          type="button"
                          className={`cc-prx-skill-pill is-${sk.color} ${active ? 'is-selected' : ''} ${
                            editingSkills ? 'is-editing' : ''
                          }`}
                          onClick={() => editingSkills && toggleSkill(sk.key)}
                          title={editingSkills ? 'Click to toggle skill' : 'Click Edit to customize'}
                        >
                          {editingSkills && active && <Check size={12} aria-hidden="true" />}
                          <span>{sk.key}</span>
                        </button>
                      );
                    })}
                  </div>
                  {editingSkills && (
                    <p className="cc-prx-skill-hint">Select your focus areas (saved on this device).</p>
                  )}

                  <div className="cc-prx-member-row">
                    <span className="cc-prx-member-lbl">
                      <CalendarDays size={16} className="is-purple" aria-hidden="true" />
                      <span>Member Since</span>
                    </span>
                    <strong>{memberSince}</strong>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* TAB: STATS */}
          {activeTab === 'stats' && (
            <section className="cc-prx-card cc-prx-tab-card" aria-label="Detailed Statistics">
              <div className="cc-prx-card-head">
                <h2>
                  <BarChart3 size={20} className="is-orange" aria-hidden="true" />
                  <span>Detailed Statistics</span>
                </h2>
                <span className="cc-prx-lvl-pill">Win Rate: {winRate}%</span>
              </div>

              <div className="cc-prx-stats-full">
                <article className="cc-prx-stat-card is-amber">
                  <CoinsStackGlyph size={30} />
                  <strong>{totalCoins.toLocaleString()}</strong>
                  <span>Total Coins</span>
                </article>
                <article className="cc-prx-stat-card is-purple">
                  <Zap size={28} fill="#A78BFA" color="#7C3AED" aria-hidden="true" />
                  <strong>{(dash?.totalXp ?? 0).toLocaleString()}</strong>
                  <span>Total XP</span>
                </article>
                <article className="cc-prx-stat-card is-green">
                  <Check size={28} strokeWidth={2.8} className="ic-green" aria-hidden="true" />
                  <strong>{problemsSolved}</strong>
                  <span>Problems Solved</span>
                </article>
                <article className="cc-prx-stat-card is-blue">
                  <Swords size={28} className="ic-blue" aria-hidden="true" />
                  <strong>
                    {wins}W / {losses}L
                  </strong>
                  <span>Record ({totalBattles} Battles)</span>
                </article>
              </div>

              <div className="cc-prx-winrate-box">
                <div className="cc-prx-xp-meta">
                  <strong>Battle Win Rate</strong>
                  <span>
                    {winRate}% ({wins} wins out of {totalBattles} battles)
                  </span>
                </div>
                <div className="cc-prx-xp-track">
                  <div className="cc-prx-xp-fill" style={{ width: `${winRate}%` }} />
                </div>
              </div>
            </section>
          )}

          {/* TAB: ACTIVITY */}
          {activeTab === 'activity' && (
            <section className="cc-prx-card cc-prx-tab-card" aria-label="All Activity">
              <div className="cc-prx-card-head">
                <h2>
                  <Activity size={20} className="is-orange" aria-hidden="true" />
                  <span>All Activity</span>
                </h2>
                <span className="cc-prx-lvl-pill">{transactions.length} Records</span>
              </div>

              {historyLoading ? (
                <div className="cc-prx-state">
                  <div className="loading-spinner" />
                </div>
              ) : historyError ? (
                <div className="cc-prx-state">Could not load activity history.</div>
              ) : transactions.length === 0 ? (
                <div className="cc-prx-state">No activity history yet.</div>
              ) : (
                <div className="cc-prx-act-list">{transactions.map(renderActivityRow)}</div>
              )}
            </section>
          )}

          {/* TAB: ACHIEVEMENTS */}
          {activeTab === 'achievements' && (
            <section className="cc-prx-card cc-prx-tab-card" aria-label="All Achievements">
              <div className="cc-prx-card-head">
                <h2>
                  <Trophy size={20} fill="#FBBF24" color="#D97706" aria-hidden="true" />
                  <span>Achievements</span>
                </h2>
                <span className="cc-prx-lvl-pill">
                  {achievements.filter((a) => a.unlocked).length} / {achievements.length} Unlocked
                </span>
              </div>

              <div className="cc-prx-ach-full-grid">
                {achievements.map((ach) => (
                  <article
                    key={ach.id}
                    className={`cc-prx-ach-card ${ach.unlocked ? 'is-unlocked' : 'is-locked'}`}
                  >
                    <HexBadge color={ach.color} icon={ach.icon} unlocked={ach.unlocked} />
                    <strong>{ach.title}</strong>
                    <p>{ach.desc}</p>
                    <div className="cc-prx-ach-foot">
                      <span className="cc-prx-ach-prog">{ach.progress}</span>
                      <span className={`cc-prx-ach-status ${ach.unlocked ? 'is-unlocked' : 'is-locked'}`}>
                        {ach.unlocked ? <Check size={12} /> : <Lock size={11} />}
                        <span>{ach.unlocked ? 'Unlocked' : 'Locked'}</span>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* TAB: SETTINGS */}
          {activeTab === 'settings' && (
            <section className="cc-prx-card cc-prx-tab-card" aria-label="Account Settings">
              <div className="cc-prx-card-head">
                <h2>
                  <Settings size={20} className="is-purple" aria-hidden="true" />
                  <span>Membership &amp; Account Details</span>
                </h2>
                <span className="cc-prx-badge is-gold">
                  <Crown size={13} aria-hidden="true" />
                  <span>{profile?.role === 'ADMIN' ? 'ADMIN' : 'PRO MEMBER'}</span>
                </span>
              </div>

              <div className="cc-prx-details-grid">
                <div className="cc-prx-detail-item">
                  <span>Username</span>
                  <strong>@{profile?.username || '—'}</strong>
                </div>
                <div className="cc-prx-detail-item">
                  <span>Display Name</span>
                  <strong>{displayLabel}</strong>
                </div>
                <div className="cc-prx-detail-item">
                  <span>Email Address</span>
                  <strong>{profile?.email || '—'}</strong>
                </div>
                <div className="cc-prx-detail-item">
                  <span>Mobile Number</span>
                  <strong>{profile?.mobileNumber || 'Not added yet'}</strong>
                </div>
                <div className="cc-prx-detail-item">
                  <span>Member Since</span>
                  <strong>{memberSince}</strong>
                </div>
                <div className="cc-prx-detail-item">
                  <span>Membership Type</span>
                  <strong>{profile?.role === 'ADMIN' ? 'Administrator' : 'Pro Member'}</strong>
                </div>
                {department && (
                  <div className="cc-prx-detail-item">
                    <span>Department</span>
                    <strong>{department}</strong>
                  </div>
                )}
                {studentYear && (
                  <div className="cc-prx-detail-item">
                    <span>Academic Year</span>
                    <strong>{studentYear}</strong>
                  </div>
                )}
              </div>

              <div className="cc-prx-settings-actions">
                <button type="button" className="cc-prx-btn-edit" onClick={openEditModal}>
                  <Pencil size={15} aria-hidden="true" />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  className="cc-prx-btn-pass"
                  onClick={() => {
                    setPasswordError('');
                    setPasswordModalOpen(true);
                  }}
                >
                  <Lock size={15} aria-hidden="true" />
                  <span>Change Password</span>
                </button>
              </div>
            </section>
          )}
        </PageContainer>
      </main>

      {/* Bottom Pastel Wave Accent */}
      <div className="cc-prx-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path
            d="M0 45 C220 110, 480 20, 760 76 C1040 125, 1260 40, 1440 24 L1440 120 L0 120 Z"
            fill="url(#prxWaveBotGrad)"
          />
          <defs>
            <linearGradient id="prxWaveBotGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#e3d2ff" stopOpacity="0.62" />
              <stop offset="50%" stopColor="#fff1e5" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#ffd7ad" stopOpacity="0.62" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="cc-prx-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setEditModalOpen(false)}>
          <div className="cc-prx-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-prx-modal-head">
              <h3>Edit Profile</h3>
              <button type="button" className="cc-prx-modal-close" onClick={() => setEditModalOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="cc-prx-modal-body">
              <div className="cc-prx-upload-row">
                <div className="cc-prx-avatar is-preview">
                  {editAvatarUrl ? (
                    <img src={editAvatarUrl} alt="Preview" className="cc-avatar-img" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                <div className="cc-prx-upload-actions">
                  <label className="cc-prx-upload-btn">
                    <Camera size={14} aria-hidden="true" />
                    <span>{editAvatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleAvatarFileChange}
                      hidden
                    />
                  </label>
                  {editAvatarUrl && (
                    <button
                      type="button"
                      className="cc-prx-btn-remove-photo"
                      onClick={() => setEditAvatarUrl('')}
                    >
                      Remove
                    </button>
                  )}
                  <small>PNG, JPG, WEBP or GIF (max 500KB)</small>
                </div>
              </div>

              <label htmlFor="editUsername">Username</label>
              <input
                id="editUsername"
                type="text"
                className="form-input"
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                maxLength={50}
                placeholder="Enter username"
                required
              />

              <label htmlFor="editEmail">Email Address</label>
              <input
                id="editEmail"
                type="email"
                className="form-input"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="your@email.com"
                required
              />

              <label htmlFor="editMobileNumber">Mobile Number</label>
              <input
                id="editMobileNumber"
                type="tel"
                className="form-input"
                value={editMobileNumber}
                onChange={(e) => setEditMobileNumber(e.target.value)}
                placeholder="Add mobile number (e.g. +91 9876543210)"
              />

              {editError && <div className="cc-prx-form-error">{editError}</div>}

              <div className="cc-prx-modal-actions">
                <button
                  type="button"
                  className="cc-prx-btn-edit"
                  onClick={() => setEditModalOpen(false)}
                  disabled={savingProfile}
                >
                  Cancel
                </button>
                <button type="submit" className="cc-prx-btn-pass" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {passwordModalOpen && (
        <div className="cc-prx-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPasswordModalOpen(false)}>
          <div className="cc-prx-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-prx-modal-head">
              <h3>Change Password</h3>
              <button type="button" className="cc-prx-modal-close" onClick={() => setPasswordModalOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="cc-prx-modal-body">
              <label htmlFor="currPass">Current Password</label>
              <input
                id="currPass"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />

              <label htmlFor="newPass">New Password</label>
              <input
                id="newPass"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />

              <label htmlFor="confirmPass">Confirm New Password</label>
              <input
                id="confirmPass"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              {passwordError && <div className="cc-prx-form-error">{passwordError}</div>}
              <div className="cc-prx-modal-actions">
                <button
                  type="button"
                  className="cc-prx-btn-edit"
                  onClick={() => setPasswordModalOpen(false)}
                  disabled={updatingPassword}
                >
                  Cancel
                </button>
                <button type="submit" className="cc-prx-btn-pass" disabled={updatingPassword}>
                  {updatingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
