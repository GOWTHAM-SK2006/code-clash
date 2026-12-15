import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CHECKIN_COOLDOWN_MS = 12 * 60 * 60 * 1000;
const CLAIM_SOUND_URL = 'https://www.myinstants.com/media/sounds/coin-mario.mp3';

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

function formatTimer(ms) {
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const mins = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((ms % (1000 * 60)) / 1000);
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ProfilePage() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(() => api.peekCache('/users/me'));
  const [dash, setDash] = useState(() => api.peekCache('/users/dashboard'));
  const [transactions, setTransactions] = useState(() => api.peekCache('/users/coins/history') || []);
  const [historyLoading, setHistoryLoading] = useState(() => !api.peekCache('/users/coins/history'));
  const [historyError, setHistoryError] = useState(false);

  const [activeTab, setActiveTab] = useState('overview');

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

  const loadProfileData = useCallback(async () => {
    const [profRes, dashRes, histRes] = await Promise.allSettled([
      api.getProfile(),
      api.getDashboard(),
      api.getCoinHistory(),
    ]);

    if (profRes.status === 'fulfilled') {
      const user = profRes.value;
      setProfile(user);
      if (user.lastCheckIn) {
        const diff = Date.now() - new Date(user.lastCheckIn).getTime();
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
  const canClaim = remainingMs <= 0 && !claiming;

  const achievements = [
    {
      id: 'daily-streak',
      icon: '📅',
      color: 'orange',
      title: 'Daily Streak',
      desc: 'Check-in regularly',
      unlocked: Boolean(profile?.lastCheckIn),
    },
    {
      id: 'first-win',
      icon: '⚔️',
      color: 'purple',
      title: 'First Win',
      desc: 'Win your first battle',
      unlocked: wins >= 1,
    },
    {
      id: 'team-player',
      icon: '👥',
      color: 'blue',
      title: 'Team Player',
      desc: 'Play a coding battle',
      unlocked: totalBattles >= 1,
    },
    {
      id: 'problem-solver',
      icon: '💡',
      color: 'green',
      title: 'Problem Solver',
      desc: 'Solve 3+ problems',
      unlocked: problemsSolved >= 3,
    },
    {
      id: 'coin-collector',
      icon: '🪙',
      color: 'orange',
      title: 'Coin Collector',
      desc: 'Hold 100+ coins',
      unlocked: totalCoins >= 100,
    },
    {
      id: 'arena-veteran',
      icon: '🏆',
      color: 'purple',
      title: 'Arena Veteran',
      desc: 'Reach Level 3+',
      unlocked: level >= 3,
    },
  ];

  const renderActivityRow = (item, idx) => {
    const isPositive = item.amount >= 0;
    return (
      <div key={item.id || idx} className="cc-prof-activity-row">
        <div className="cc-prof-activity-left">
          <div className={`cc-prof-activity-icon ${isPositive ? 'credit' : 'debit'}`}>
            {isPositive ? '↗' : '↙'}
          </div>
          <div className="cc-prof-activity-info">
            <div className="cc-prof-activity-title">{item.reason}</div>
            <div className="cc-prof-activity-time">{formatActivityDate(item.createdAt)}</div>
          </div>
        </div>
        <div className={`cc-prof-activity-amount ${isPositive ? 'credit' : 'debit'}`}>
          {isPositive ? '+' : ''}
          {item.amount} Coins
        </div>
      </div>
    );
  };

  return (
    <div className="cc-prof-page">
      <Navbar activePage="profile" />

      <main className="page-content cc-prof-main">
        <PageContainer>
          {toast && (
            <div className={`alert alert-${toast.type}`} style={{ display: 'block', marginBottom: '1rem' }}>
              {toast.text}
            </div>
          )}

          {/* Profile Hero Banner */}
          <section className="cc-prof-hero">
            <div className="cc-prof-hero-left">
              <div className="cc-prof-avatar">
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={displayLabel} className="cc-avatar-img" />
                ) : (
                  initials
                )}
              </div>
              <div className="cc-prof-identity">
                <h1 className="cc-prof-name">{displayLabel}</h1>
                <div className="cc-prof-email">
                  <span>✉️</span>
                  <span>{profile?.email || '...'}</span>
                  {profile?.username && <span className="cc-prof-handle-sep">• @{profile.username}</span>}
                </div>
                <div className="cc-prof-email">
                  <span>📱</span>
                  {profile?.mobileNumber ? (
                    <span>{profile.mobileNumber}</span>
                  ) : (
                    <button type="button" className="cc-prof-add-mobile-link" onClick={openEditModal}>
                      Add mobile number
                    </button>
                  )}
                </div>

                <div className="cc-prof-badges">
                  <span className="cc-prof-badge cc-prof-badge-gold">👑 PRO MEMBER</span>
                  <span className="cc-prof-badge cc-prof-badge-lvl">🔥 LVL {level}</span>
                  {studentYear && <span className="cc-prof-badge cc-prof-badge-sub">{studentYear}</span>}
                  {department && <span className="cc-prof-badge cc-prof-badge-sub">{department}</span>}
                </div>

                <div className="cc-prof-actions">
                  <button type="button" className="cc-prof-btn-edit" onClick={openEditModal}>
                    ✏️ Edit Profile
                  </button>
                  <button
                    type="button"
                    className="cc-prof-btn-pass"
                    onClick={() => {
                      setPasswordError('');
                      setPasswordModalOpen(true);
                    }}
                  >
                    🔒 Change Password
                  </button>
                </div>
              </div>
            </div>

            <div className="cc-prof-hero-art" aria-hidden="true">
              <div className="cc-prof-art-glow"></div>
              <div className="cc-prof-art-laptop">
                <span>&lt;/&gt;</span>
              </div>
              <div className="cc-prof-art-trophy">🏆</div>
            </div>
          </section>

          {/* Navigation Tabs */}
          <div className="cc-prof-tabs" role="tablist" aria-label="Profile sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              className={`cc-prof-tab ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              🏠 Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'stats'}
              className={`cc-prof-tab ${activeTab === 'stats' ? 'active' : ''}`}
              onClick={() => setActiveTab('stats')}
            >
              📊 Stats
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'activity'}
              className={`cc-prof-tab ${activeTab === 'activity' ? 'active' : ''}`}
              onClick={() => setActiveTab('activity')}
            >
              〰️ Activity
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'achievements'}
              className={`cc-prof-tab ${activeTab === 'achievements' ? 'active' : ''}`}
              onClick={() => setActiveTab('achievements')}
            >
              🏆 Achievements
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="cc-prof-grid">
              {/* Left Column */}
              <div className="cc-prof-col-left">
                {/* 4 Stat Cards */}
                <div className="cc-prof-stats-grid">
                  <div className="cc-prof-stat-card cc-prof-stat-orange">
                    <div className="cc-prof-stat-icon">🪙</div>
                    <div className="cc-prof-stat-val">{totalCoins}</div>
                    <div className="cc-prof-stat-lbl">Coins</div>
                  </div>
                  <div className="cc-prof-stat-card cc-prof-stat-purple">
                    <div className="cc-prof-stat-icon">⚔️</div>
                    <div className="cc-prof-stat-val">{wins}</div>
                    <div className="cc-prof-stat-lbl">Wins</div>
                  </div>
                  <div className="cc-prof-stat-card cc-prof-stat-blue">
                    <div className="cc-prof-stat-icon">📚</div>
                    <div className="cc-prof-stat-val">{totalBattles}</div>
                    <div className="cc-prof-stat-lbl">Battles</div>
                  </div>
                  <div className="cc-prof-stat-card cc-prof-stat-green">
                    <div className="cc-prof-stat-icon">⭐</div>
                    <div className="cc-prof-stat-val">LVL {level}</div>
                    <div className="cc-prof-stat-lbl">Player Level</div>
                  </div>
                </div>

                {/* Daily Check-in */}
                <div className="cc-prof-checkin">
                  <div className="cc-prof-checkin-left">
                    <div className="cc-prof-checkin-icon">📅</div>
                    <div>
                      <h3 className="cc-prof-checkin-title">Daily Check-in</h3>
                      <p className="cc-prof-checkin-sub">Claim 30 coins every 12 hours</p>
                    </div>
                  </div>
                  <div className="cc-prof-checkin-right">
                    <button
                      type="button"
                      disabled={!canClaim}
                      onClick={handleClaimCheckIn}
                      className="cc-prof-claim-btn"
                    >
                      <span>{remainingMs > 0 ? '✅' : '🎁'}</span>
                      <span>{claiming ? 'Claiming...' : remainingMs > 0 ? 'Claimed' : 'Claim Now'}</span>
                    </button>
                    {remainingMs > 0 && (
                      <div className="cc-prof-checkin-timer">Next claim in {formatTimer(remainingMs)}</div>
                    )}
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="cc-prof-card">
                  <div className="cc-prof-card-head">
                    <h3>⚡ Recent Activity</h3>
                    <button
                      type="button"
                      className="cc-prof-see-all"
                      onClick={() => setActiveTab('activity')}
                    >
                      See All →
                    </button>
                  </div>

                  {historyLoading ? (
                    <div className="loading-spinner"></div>
                  ) : historyError ? (
                    <div className="empty-gaming">
                      <div className="empty-text">Failed to load recent activity</div>
                    </div>
                  ) : transactions.length === 0 ? (
                    <div className="empty-gaming">
                      <div className="empty-icon">⚡</div>
                      <div className="empty-text">No recent activity yet</div>
                    </div>
                  ) : (
                    <div className="cc-prof-activity-list">{transactions.slice(0, 3).map(renderActivityRow)}</div>
                  )}
                </div>
              </div>

              {/* Right Column */}
              <div className="cc-prof-col-right">
                {/* Player Progression */}
                <div className="cc-prof-card">
                  <div className="cc-prof-card-head">
                    <h3>📊 Player Progression</h3>
                    <span className="cc-prof-lvl-pill">LVL {level}</span>
                  </div>
                  <div className="cc-prof-xp-track">
                    <div className="cc-prof-xp-fill" style={{ width: `${xpProgressPercent}%` }}></div>
                  </div>
                  <div className="cc-prof-xp-meta">
                    <div className="cc-prof-xp-main">
                      {currentLevelXp} XP / {nextLevelXp} XP
                    </div>
                    <div className="cc-prof-xp-sub">
                      {xpToNext} XP to Level {level + 1}
                    </div>
                  </div>
                </div>

                {/* Achievements Preview */}
                <div className="cc-prof-card">
                  <div className="cc-prof-card-head">
                    <h3>🏆 Achievements</h3>
                    <button
                      type="button"
                      className="cc-prof-see-all"
                      onClick={() => setActiveTab('achievements')}
                    >
                      See All →
                    </button>
                  </div>
                  <div className="cc-prof-ach-preview-grid">
                    {achievements.slice(0, 3).map((ach) => (
                      <div
                        key={ach.id}
                        className={`cc-prof-ach-mini cc-prof-ach-${ach.color} ${
                          ach.unlocked ? 'unlocked' : 'locked'
                        }`}
                      >
                        <div className="cc-prof-ach-icon">{ach.icon}</div>
                        <div className="cc-prof-ach-title">{ach.title}</div>
                        <div className="cc-prof-ach-desc">{ach.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="cc-prof-card cc-prof-tab-panel">
              <div className="cc-prof-card-head">
                <h3>📊 Detailed Statistics</h3>
                <span className="cc-prof-lvl-pill">Win Rate: {winRate}%</span>
              </div>
              <div className="cc-prof-full-stats-grid">
                <div className="cc-prof-stat-card cc-prof-stat-orange">
                  <div className="cc-prof-stat-icon">🪙</div>
                  <div className="cc-prof-stat-val">{totalCoins}</div>
                  <div className="cc-prof-stat-lbl">Total Coins</div>
                </div>
                <div className="cc-prof-stat-card cc-prof-stat-purple">
                  <div className="cc-prof-stat-icon">⚡</div>
                  <div className="cc-prof-stat-val">{dash?.totalXp ?? 0}</div>
                  <div className="cc-prof-stat-lbl">Total XP</div>
                </div>
                <div className="cc-prof-stat-card cc-prof-stat-green">
                  <div className="cc-prof-stat-icon">✅</div>
                  <div className="cc-prof-stat-val">{problemsSolved}</div>
                  <div className="cc-prof-stat-lbl">Problems Solved</div>
                </div>
                <div className="cc-prof-stat-card cc-prof-stat-blue">
                  <div className="cc-prof-stat-icon">⚔️</div>
                  <div className="cc-prof-stat-val">
                    {wins}W / {losses}L
                  </div>
                  <div className="cc-prof-stat-lbl">Record ({totalBattles} Battles)</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="cc-prof-card cc-prof-tab-panel">
              <div className="cc-prof-card-head">
                <h3>〰️ All Activity</h3>
                <span className="cc-prof-lvl-pill">{transactions.length} Records</span>
              </div>
              {historyLoading ? (
                <div className="loading-spinner"></div>
              ) : transactions.length === 0 ? (
                <div className="empty-gaming">
                  <div className="empty-icon">⚡</div>
                  <div className="empty-text">No activity history yet</div>
                </div>
              ) : (
                <div className="cc-prof-activity-list">{transactions.map(renderActivityRow)}</div>
              )}
            </div>
          )}

          {activeTab === 'achievements' && (
            <div className="cc-prof-card cc-prof-tab-panel">
              <div className="cc-prof-card-head">
                <h3>🏆 Achievements</h3>
                <span className="cc-prof-lvl-pill">
                  {achievements.filter((a) => a.unlocked).length} / {achievements.length} Unlocked
                </span>
              </div>
              <div className="cc-prof-ach-full-grid">
                {achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`cc-prof-ach-mini cc-prof-ach-${ach.color} ${
                      ach.unlocked ? 'unlocked' : 'locked'
                    }`}
                  >
                    <div className="cc-prof-ach-icon">{ach.icon}</div>
                    <div className="cc-prof-ach-title">{ach.title}</div>
                    <div className="cc-prof-ach-desc">{ach.desc}</div>
                    <span className={`cc-prof-ach-status ${ach.unlocked ? 'unlocked' : 'locked'}`}>
                      {ach.unlocked ? '✓ Unlocked' : '🔒 Locked'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PageContainer>
      </main>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="cc-prof-modal-backdrop" onClick={() => setEditModalOpen(false)}>
          <div className="cc-prof-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-prof-modal-head">
              <h3>Edit Profile</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="cc-prof-modal-body">
              <div className="cc-prof-avatar-upload-row">
                <div className="cc-prof-avatar cc-prof-avatar-preview">
                  {editAvatarUrl ? (
                    <img src={editAvatarUrl} alt="Preview" className="cc-avatar-img" />
                  ) : (
                    initials
                  )}
                </div>
                <div className="cc-prof-avatar-upload-actions">
                  <label className="cc-prof-upload-btn">
                    📷 {editAvatarUrl ? 'Change Photo' : 'Upload Photo'}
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
                      className="btn btn-ghost btn-sm"
                      onClick={() => setEditAvatarUrl('')}
                    >
                      Remove
                    </button>
                  )}
                  <span className="cc-prof-upload-hint">PNG, JPG, WEBP or GIF (max 500KB)</span>
                </div>
              </div>

              <label className="cc-prof-field-lbl" htmlFor="editUsername">
                Username
              </label>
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

              <label className="cc-prof-field-lbl" htmlFor="editEmail">
                Email Address
              </label>
              <input
                id="editEmail"
                type="email"
                className="form-input"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="your@email.com"
                required
              />

              <label className="cc-prof-field-lbl" htmlFor="editMobileNumber">
                Mobile Number
              </label>
              <input
                id="editMobileNumber"
                type="tel"
                className="form-input"
                value={editMobileNumber}
                onChange={(e) => setEditMobileNumber(e.target.value)}
                placeholder="Add mobile number (e.g. +91 9876543210)"
              />

              {editError && <div className="cc-prof-form-error">{editError}</div>}

              <div className="cc-prof-modal-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setEditModalOpen(false)}
                  disabled={savingProfile}
                >
                  Cancel
                </button>
                <button type="submit" className="cc-prof-modal-submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {passwordModalOpen && (
        <div className="cc-prof-modal-backdrop" onClick={() => setPasswordModalOpen(false)}>
          <div className="cc-prof-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-prof-modal-head">
              <h3>Change Password</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPasswordModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="cc-prof-modal-body">
              <label className="cc-prof-field-lbl" htmlFor="currPass">
                Current Password
              </label>
              <input
                id="currPass"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />

              <label className="cc-prof-field-lbl" htmlFor="newPass">
                New Password
              </label>
              <input
                id="newPass"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />

              <label className="cc-prof-field-lbl" htmlFor="confirmPass">
                Confirm New Password
              </label>
              <input
                id="confirmPass"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              {passwordError && <div className="cc-prof-form-error">{passwordError}</div>}
              <button type="submit" className="cc-prof-modal-submit" disabled={updatingPassword}>
                {updatingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
