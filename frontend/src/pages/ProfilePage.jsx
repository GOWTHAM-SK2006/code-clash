import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';

const AVATAR_COLORS = [
  ['#3A245E', '#1B1031'],
  ['#1E3A8A', '#1E1B4B'],
  ['#064E3B', '#022C22'],
  ['#7C2D12', '#431407'],
];

const CHECKIN_COOLDOWN_MS = 12 * 60 * 60 * 1000;
const CLAIM_SOUND_URL = 'https://www.myinstants.com/media/sounds/coin-mario.mp3';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [remainingMs, setRemainingMs] = useState(0);
  const [claiming, setClaiming] = useState(false);

  const loadProfileData = useCallback(async () => {
    try {
      const user = await api.getProfile();
      setProfile(user);
      if (user.lastCheckIn) {
        const diff = Date.now() - new Date(user.lastCheckIn).getTime();
        setRemainingMs(Math.max(0, CHECKIN_COOLDOWN_MS - diff));
      } else {
        setRemainingMs(0);
      }
    } catch (err) {
      console.error('Error loading profile:', err);
    }

    try {
      const hist = await api.getCoinHistory();
      setTransactions(Array.isArray(hist) ? hist : []);
      setHistoryError(false);
    } catch (err) {
      console.error('Error loading coin history:', err);
      setHistoryError(true);
    } finally {
      setHistoryLoading(false);
    }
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
      await loadProfileData();
    } catch (err) {
      alert(err.message || 'Failed to claim check-in');
    } finally {
      setClaiming(false);
    }
  };

  const handleChangePassword = async () => {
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
      alert('Password updated successfully!');
      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const displayLabel = profile?.displayName?.trim() || profile?.username || '...';
  const initials = displayLabel !== '...' ? displayLabel.substring(0, 2).toUpperCase() : '--';
  const colorPair = AVATAR_COLORS[displayLabel.length % AVATAR_COLORS.length];
  const studentYear = api.getStudentYear(profile?.username);
  const department = api.getDepartment(profile?.username);

  const formatTimer = (ms) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const mins = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((ms % (1000 * 60)) / 1000);
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const renderTransaction = (item, idx) => {
    const isPositive = item.amount >= 0;
    const date = new Date(item.createdAt);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'short' });
    return (
      <div
        key={item.id || idx}
        className="transaction-card p-3 flex items-center justify-between group shadow-sm"
        style={{
          background: 'rgba(255, 255, 255, 0.015)',
          border: '1px solid rgba(255, 255, 255, 0.04)',
          borderRadius: '1rem',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isPositive ? 'bg-[#00C853]/10 text-[#00C853]' : 'bg-[#FF3D00]/10 text-[#FF3D00]'
            } border border-white/5 shadow-inner`}
          >
            <span className="text-xs font-black">{isPositive ? '＋' : '－'}</span>
          </div>
          <div>
            <h4 className="text-[11px] font-black text-white group-hover:text-[#FF6B00] transition-colors line-clamp-1">
              {item.reason}
            </h4>
            <p className="text-[8px] font-bold text-gray-600 uppercase tracking-widest mt-0.5">
              {month} {day} • {isPositive ? 'Credit' : 'Debit'}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-xs font-black ${isPositive ? 'text-[#00C853]' : 'text-[#FF3D00]'}`}>
            {isPositive ? '+' : ''}
            {item.amount}
          </div>
        </div>
      </div>
    );
  };

  const canClaim = remainingMs <= 0 && !claiming;

  return (
    <div style={{ background: 'radial-gradient(circle at top right, #121217, #0A0A0C)', minHeight: '100vh' }}>
      <Navbar activePage="profile" />

      <main className="page-content min-h-screen pt-24 pb-12">
        <PageContainer className="space-y-8">
          <section
            className="p-6 rounded-2xl relative overflow-hidden flex flex-col md:flex-row items-center gap-6 shadow-xl"
            style={{
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.04)',
              backdropFilter: 'blur(24px)',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B00]/5 to-transparent pointer-events-none"></div>
            <div
              className="relative z-10 w-24 h-24 rounded-full border-2 border-[#FF6B00]/30 flex items-center justify-center text-3xl font-black text-[#FFD8B8] shadow-md shadow-[#FF6B00]/10"
              style={{ background: `linear-gradient(135deg, ${colorPair[0]}, ${colorPair[1]})` }}
            >
              {initials}
            </div>
            <div className="relative z-10 flex-1 text-center md:text-left space-y-1">
              <h1 className="text-3xl font-black tracking-tight text-white">{displayLabel}</h1>
              <p className="text-base font-medium text-gray-400 opacity-70">{profile?.email || '...'}</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-3">
                <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold text-[#FF6B00] uppercase tracking-widest">
                  Pro Member
                </div>
                {studentYear && (
                  <div className="px-3 py-1 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/20 text-[10px] font-bold text-[#FF6B00] uppercase tracking-widest">
                    {studentYear}
                  </div>
                )}
                {profile?.section && (
                  <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold text-[#FF6B00] uppercase tracking-widest">
                    Section {profile.section}
                  </div>
                )}
                {department && (
                  <div className="px-3 py-1 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/20 text-[10px] font-bold text-[#FF6B00] uppercase tracking-widest">
                    {department}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPasswordError('');
                    setPasswordModalOpen(true);
                  }}
                  className="px-3 py-1 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/20 text-[10px] font-bold text-[#FF6B00] uppercase tracking-widest hover:bg-[#FF6B00]/20 transition-all flex items-center gap-1.5"
                >
                  <span className="text-xs">🔑</span>
                  Change Password
                </button>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              <div
                className="p-6 flex items-center justify-between group h-40 rounded-3xl"
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid rgba(255, 255, 255, 0.04)',
                }}
              >
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest opacity-60">
                    Total Balance
                  </p>
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-5xl font-black text-white tracking-tighter">{profile?.coins ?? 0}</h3>
                    <span className="text-[#FF6B00] font-bold text-base uppercase italic tracking-wider">Coins</span>
                  </div>
                </div>
                <div className="relative">
                  <span className="text-6xl relative z-10">🪙</span>
                </div>
              </div>

              <div
                className="p-6 flex flex-col md:flex-row items-center justify-between group gap-6 relative overflow-hidden rounded-3xl"
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid rgba(255, 255, 255, 0.04)',
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[#FF6B00]/5 to-transparent pointer-events-none"></div>
                <div className="relative z-10 space-y-1 text-center md:text-left">
                  <h3 className="text-xl font-black text-white tracking-tight">Daily Check-in</h3>
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest opacity-60">
                    Claim 30 Coins every 12 hours
                  </p>
                </div>
                <div className="relative z-10 w-full md:w-auto text-center md:text-right">
                  <button
                    type="button"
                    disabled={!canClaim}
                    onClick={handleClaimCheckIn}
                    className="w-full md:w-auto bg-[#FF6B00] hover:bg-[#FF8C32] text-black font-black py-3 px-8 rounded-xl transition-all active:scale-95 shadow-lg shadow-[#FF6B00]/10 text-xs uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-white/5 disabled:text-gray-500 disabled:shadow-none flex items-center justify-center gap-2"
                  >
                    <span>{remainingMs > 0 ? '✅' : '📅'}</span>
                    <span>{claiming ? 'Claiming...' : remainingMs > 0 ? 'Claimed' : 'Claim Now'}</span>
                  </button>
                  {remainingMs > 0 && (
                    <div className="mt-2">
                      <p className="text-[10px] font-black text-[#FF6B00] uppercase tracking-widest">
                        Next claim in: <span className="font-mono">{formatTimer(remainingMs)}</span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest opacity-60">
                  Recent History
                </h3>
                {transactions.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setHistoryModalOpen(true)}
                    className="text-[9px] font-black text-[#FF6B00] uppercase tracking-widest hover:underline"
                  >
                    See All
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {historyLoading ? (
                  <div className="px-6 py-12 text-center text-gray-700">
                    <div className="w-5 h-5 border-2 border-white/5 border-t-[#FF6B00] rounded-full animate-spin mx-auto mb-2"></div>
                    <span className="text-[9px] font-bold uppercase tracking-widest">Loading Records...</span>
                  </div>
                ) : historyError ? (
                  <div className="p-8 text-center text-red-500 bg-red-500/10 border border-red-500/20 rounded-3xl">
                    <p className="font-bold">Failed to load recent history</p>
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="p-12 text-center text-gray-500 italic bg-white/5 rounded-3xl border border-white/5">
                    No coin history found.
                  </div>
                ) : (
                  transactions.slice(0, 3).map(renderTransaction)
                )}
              </div>
            </div>
          </div>
        </PageContainer>
      </main>

      {historyModalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', zIndex: 1000 }}
          onClick={() => setHistoryModalOpen(false)}
        >
          <div
            className="flex flex-col w-full max-w-xl max-h-[80vh] rounded-3xl p-6"
            style={{ background: 'rgba(10,10,12,0.95)', border: '1px solid rgba(255,255,255,0.08)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-xl font-black text-white tracking-tight">Transaction History</h3>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="p-2 hover:bg-white/5 rounded-full text-gray-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 pt-6 overflow-y-auto">{transactions.map(renderTransaction)}</div>
          </div>
        </div>
      )}

      {passwordModalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', zIndex: 1000 }}
          onClick={() => setPasswordModalOpen(false)}
        >
          <div
            className="flex flex-col w-full max-w-md rounded-3xl p-6"
            style={{ background: 'rgba(10,10,12,0.95)', border: '1px solid rgba(255,255,255,0.08)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-xl font-black text-white tracking-tight">Change Password</h3>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="p-2 hover:bg-white/5 rounded-full text-gray-500 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="pt-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">
                  Current Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">
                  New Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF6B00]"
                />
              </div>

              {passwordError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-[10px] font-bold uppercase tracking-wider text-center">
                  {passwordError}
                </div>
              )}

              <button
                type="button"
                disabled={updatingPassword}
                onClick={handleChangePassword}
                className="w-full bg-[#FF6B00] hover:bg-[#FF8C32] text-black font-black py-3.5 rounded-xl transition-all text-[10px] uppercase tracking-widest mt-2"
              >
                {updatingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

