import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  Check,
  Home,
  Info,
  LogOut,
  Menu,
  Moon,
  Sun,
  Swords,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

function timeAgo(isoTime) {
  if (!isoTime) return 'just now';
  const createdAt = new Date(isoTime);
  const seconds = Math.max(1, Math.floor((Date.now() - createdAt.getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function getNotifIcon(type) {
  switch (type) {
    case 'EVENT_ANNOUNCED':
      return '📢';
    case 'BIDDING_SELECTED':
      return '🏆';
    case 'BIDDING_REFUNDED':
      return '💰';
    case 'CONTEST_READY':
      return '🏁';
    default:
      return '🔔';
  }
}

function BrandBolt() {
  return (
    <svg
      className="cc-nbx-bolt"
      width="24"
      height="26"
      viewBox="0 0 24 28"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ccNbxBoltGrad" x1="12" y1="1" x2="10" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD233" />
          <stop offset="52%" stopColor="#FF7900" />
          <stop offset="100%" stopColor="#FF4800" />
        </linearGradient>
      </defs>
      <path
        d="M15.4 1.5L3.8 15.1c-.45.52-.08 1.32.61 1.32h6.3L8.6 26.2c-.15.69.7 1.12 1.17.58l10.65-12.5c.45-.52.08-1.32-.61-1.32h-6.1l2.8-10.8c.18-.69-.64-1.17-1.11-.66z"
        fill="url(#ccNbxBoltGrad)"
      />
    </svg>
  );
}

function sanitizeNotifText(text) {
  return String(text || '')
    .replace(/\bAI Battle\b/gi, 'Battle')
    .replace(/\bAI Opponent(?:\s*\([^)]*\))?/gi, 'Opponent')
    .replace(/AI submission failed/gi, 'Opponent submission failed')
    .replace(/\bArtificial Intelligence\b/gi, 'Opponent')
    .trim();
}

export default function Navbar({ activePage }) {
  const { user, isLoggedIn, logout, platformSettings } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('alerts');
  const [friendNotifs, setFriendNotifs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [alertCount, setAlertCount] = useState(0);
  const [acceptingId, setAcceptingId] = useState(null);
  const wrapRef = useRef(null);
  const themeWrapRef = useRef(null);
  const navRef = useRef(null);

  const fullName = (user?.displayName || user?.username || 'User').trim();
  const initials =
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'U';

  const refreshAllNotifications = useCallback(async () => {
    if (!isLoggedIn) return;
    const [friendRes, countRes, notifsRes] = await Promise.allSettled([
      api.getFriendNotifications(),
      api.getNotificationCount(),
      api.getNotifications(),
    ]);

    if (friendRes.status === 'fulfilled') {
      setFriendNotifs(friendRes.value || []);
    }
    if (countRes.status === 'fulfilled') {
      setAlertCount(countRes.value?.count || 0);
    }
    if (notifsRes.status === 'fulfilled') {
      setNotifications(notifsRes.value || []);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) return;
    refreshAllNotifications();
    const timer = setInterval(() => {
      if (!document.hidden) refreshAllNotifications();
    }, 20000);
    return () => clearInterval(timer);
  }, [isLoggedIn, refreshAllNotifications]);

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
    setThemeMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (themeWrapRef.current && !themeWrapRef.current.contains(e.target)) {
        setThemeMenuOpen(false);
      }
      if (mobileOpen && navRef.current && !navRef.current.contains(e.target)) {
        setMobileOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setThemeMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('click', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('click', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [mobileOpen]);

  const handleMarkAllRead = async () => {
    try {
      await api.markNotificationsRead();
      refreshAllNotifications();
    } catch {
      // ignore
    }
  };

  const handleAcceptFriend = async (requestId) => {
    setAcceptingId(requestId);
    try {
      await api.acceptFriendRequest(requestId);
      await refreshAllNotifications();
      window.dispatchEvent(new CustomEvent('cc:friendsUpdated'));
    } catch {
      // ignore
    } finally {
      setAcceptingId(null);
    }
  };

  const totalCount = friendNotifs.length + alertCount;
  const pages = platformSettings?.pages || {};

  const navItems = isLoggedIn
    ? [
        { key: 'dashboard', to: '/dashboard', label: 'Dashboard', Icon: Home, fillOnActive: true },
        { key: 'battle', to: '/battle-mode', label: 'Battle', Icon: Swords },
        { key: 'events', to: '/events', label: 'Events', Icon: CalendarDays },
        { key: 'leaderboard', to: '/leaderboard', label: 'Leaderboard', Icon: Trophy },
        { key: 'friends', to: '/friends', label: 'Friends', Icon: Users },
      ]
    : [
        { key: 'home', to: '/', label: 'Home', Icon: Home, fillOnActive: true },
        { key: 'battle', to: '/battle-mode', label: 'Battle', Icon: Swords },
        { key: 'events', to: '/events', label: 'Events', Icon: CalendarDays },
        { key: 'leaderboard', to: '/leaderboard', label: 'Leaderboard', Icon: Trophy },
        { key: 'about', to: '/about', label: 'About', Icon: Info },
      ];

  const handleNavClick = (item, e) => {
    if (pages[item.key] === false) {
      e.preventDefault();
      return;
    }
    setMobileOpen(false);
  };

  return (
    <header className="cc-nbx-shell">
      {mobileOpen && (
        <div
          className="cc-nbx-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="cc-nbx-container" ref={navRef}>
        <nav className="navbar cc-nbx" id="navbar" aria-label="Primary navigation">
          {/* Left: Brand Logo */}
          <Link to="/" className="logo cc-nbx-logo" onClick={() => setMobileOpen(false)}>
            <BrandBolt />
            <span className="cc-nbx-brand-text">
              <strong className="cc-nbx-code">Code</strong>{' '}
              <strong className="cc-nbx-clash">Clash</strong>
            </span>
          </Link>

          <span className="cc-nbx-divider cc-nbx-desktop-only" aria-hidden="true" />

          {/* Centre: Navigation Links */}
          <ul className="nav-links cc-nbx-links">
            {navItems.map((item) => {
              const { Icon } = item;
              const disabled = pages[item.key] === false;
              const isActive = activePage === item.key;
              return (
                <li key={item.key}>
                  <Link
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`cc-nav-link cc-nbx-link ${isActive ? 'active' : ''} ${disabled ? 'nav-disabled' : ''}`}
                    title={disabled ? 'Temporarily Offline' : undefined}
                    onClick={(e) => handleNavClick(item, e)}
                  >
                    <Icon
                      className="cc-nbx-link-icon"
                      size={17}
                      strokeWidth={isActive ? 2.25 : 1.95}
                      fill={isActive && item.fillOnActive ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <span className="cc-nbx-divider cc-nbx-desktop-only" aria-hidden="true" />

          {/* Right: Theme, Notifications, Auth / Profile */}
          <div className="nav-auth cc-nbx-actions">
            <div className={`cc-theme-wrap cc-nbx-theme-wrap ${themeMenuOpen ? 'open' : ''}`} ref={themeWrapRef}>
              <button
                type="button"
                className="cc-theme-btn cc-nbx-theme-btn"
                aria-label={`Theme (${theme === 'light' ? 'Light' : 'Dark'} mode)`}
                aria-haspopup="menu"
                aria-expanded={themeMenuOpen}
                title="Switch theme"
                onClick={(e) => {
                  e.stopPropagation();
                  setDropdownOpen(false);
                  setThemeMenuOpen((o) => !o);
                }}
              >
                {theme === 'light' ? (
                  <Sun size={18} strokeWidth={2.2} fill="#FBBF24" color="#EA7C00" aria-hidden="true" />
                ) : (
                  <Moon size={17} strokeWidth={2.1} fill="rgba(167, 139, 250, 0.25)" color="#C4B5FD" aria-hidden="true" />
                )}
              </button>

              {themeMenuOpen && (
                <div className="cc-theme-dropdown cc-nbx-dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={theme === 'light'}
                    className={`cc-theme-option ${theme === 'light' ? 'active' : ''}`}
                    onClick={() => {
                      setTheme('light');
                      setThemeMenuOpen(false);
                    }}
                  >
                    <span className="cc-nbx-opt-label">
                      <Sun size={15} strokeWidth={2.2} aria-hidden="true" />
                      Light Mode
                    </span>
                    {theme === 'light' && <Check size={15} className="cc-theme-check" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={theme === 'dark'}
                    className={`cc-theme-option ${theme === 'dark' ? 'active' : ''}`}
                    onClick={() => {
                      setTheme('dark');
                      setThemeMenuOpen(false);
                    }}
                  >
                    <span className="cc-nbx-opt-label">
                      <Moon size={15} strokeWidth={2.1} aria-hidden="true" />
                      Dark Mode
                    </span>
                    {theme === 'dark' && <Check size={15} className="cc-theme-check" aria-hidden="true" />}
                  </button>
                </div>
              )}
            </div>

            {isLoggedIn ? (
              <>
                <div
                  className={`notification-wrap ${dropdownOpen ? 'open' : ''}`}
                  id="friendNotificationWrap"
                  ref={wrapRef}
                >
                  <button
                    type="button"
                    className="notification-bell cc-nbx-icon-btn"
                    id="friendNotificationBell"
                    aria-label="Notifications"
                    aria-expanded={dropdownOpen}
                    title="Notifications"
                    onClick={(e) => {
                      e.stopPropagation();
                      setThemeMenuOpen(false);
                      setMobileOpen(false);
                      setDropdownOpen((o) => !o);
                    }}
                  >
                    <Bell size={18} strokeWidth={2} aria-hidden="true" />
                    <span
                      className={`notification-badge ${totalCount > 0 ? '' : 'hidden'}`}
                      id="friendNotificationBadge"
                    >
                      {totalCount > 99 ? '99+' : totalCount}
                    </span>
                  </button>

                  <div
                    className="notification-dropdown cc-nbx-notif-dropdown"
                    id="friendNotificationDropdown"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="notification-header">
                      <h3>Notifications</h3>
                      <button
                        type="button"
                        className="icon-logout-btn"
                        id="closeNotifBtn"
                        aria-label="Close notifications"
                        style={{ width: '28px', height: '28px', fontSize: '0.8rem' }}
                        onClick={() => setDropdownOpen(false)}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="notification-tabs">
                      <button
                        type="button"
                        className={`notification-tab ${activeTab === 'alerts' ? 'active' : ''}`}
                        onClick={() => setActiveTab('alerts')}
                      >
                        <Bell size={14} aria-hidden="true" /> Alerts
                      </button>
                      <button
                        type="button"
                        className={`notification-tab ${activeTab === 'friends' ? 'active' : ''}`}
                        onClick={() => setActiveTab('friends')}
                      >
                        <UserPlus size={14} aria-hidden="true" /> Requests
                      </button>
                    </div>

                    {activeTab === 'alerts' ? (
                      <div className="notification-list" id="notifContentAlerts">
                        {notifications.length === 0 ? (
                          <div className="notification-empty">
                            <div className="notification-empty-icon">
                              <Bell size={26} aria-hidden="true" />
                            </div>
                            <div className="notification-empty-text">No notifications yet</div>
                          </div>
                        ) : (
                          notifications.slice(0, 20).map((n, idx) => (
                            <div
                              key={n.id || idx}
                              className={`notification-item ${n.read ? '' : 'unread'}`}
                              style={n.read ? { opacity: 0.7 } : undefined}
                              onClick={() => {
                                if (n.targetUrl) {
                                  setDropdownOpen(false);
                                  if (n.targetUrl.startsWith('http')) {
                                    window.location.href = n.targetUrl;
                                  } else {
                                    navigate(n.targetUrl.startsWith('/') ? n.targetUrl : `/${n.targetUrl}`);
                                  }
                                }
                              }}
                            >
                              <div className="notification-icon">{getNotifIcon(n.type)}</div>
                              <div className="notification-content">
                                <div className="notification-item-title">{sanitizeNotifText(n.title)}</div>
                                <div className="notification-item-msg">{sanitizeNotifText(n.message)}</div>
                                <div className="notification-item-time">{timeAgo(n.createdAt)}</div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      <div className="notification-list" id="notifContentFriends">
                        {friendNotifs.length === 0 ? (
                          <div className="notification-empty">
                            <div className="notification-empty-icon">
                              <Users size={26} aria-hidden="true" />
                            </div>
                            <div className="notification-empty-text">No pending friend requests</div>
                          </div>
                        ) : (
                          friendNotifs.map((item) => (
                            <div key={item.requestId} className="notification-item">
                              <div className="notification-icon">
                                <Users size={16} aria-hidden="true" />
                              </div>
                              <div className="notification-content">
                                <div className="notification-item-title">
                                  {item.fromDisplayName || item.fromUsername || 'Coder'}
                                </div>
                                <div className="notification-item-msg">Sent you a friend request</div>
                                <div className="notification-item-time">{timeAgo(item.createdAt)}</div>
                              </div>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm notification-accept-btn"
                                disabled={acceptingId === item.requestId}
                                onClick={() => handleAcceptFriend(item.requestId)}
                              >
                                {acceptingId === item.requestId ? 'Accepting...' : 'Accept'}
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {alertCount > 0 && activeTab === 'alerts' && (
                      <div className="notification-footer" id="notifMarkReadWrap">
                        <button
                          type="button"
                          id="markAllReadBtn"
                          className="clear-all-btn"
                          onClick={handleMarkAllRead}
                        >
                          <Check size={14} aria-hidden="true" /> Mark All as Read
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <Link
                  to="/profile"
                  aria-current={activePage === 'profile' ? 'page' : undefined}
                  className={`profile-chip cc-nbx-profile-chip cc-nbx-desktop-only ${activePage === 'profile' ? 'active' : ''}`}
                >
                  <span className="profile-avatar">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={fullName} className="cc-avatar-img" />
                    ) : (
                      initials
                    )}
                  </span>
                  <span>Profile</span>
                </Link>

                <button
                  type="button"
                  onClick={logout}
                  className="icon-logout-btn cc-nbx-icon-btn cc-nbx-logout-btn cc-nbx-desktop-only"
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogOut size={16} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  aria-current={activePage === 'login' ? 'page' : undefined}
                  className={`cc-nbx-btn-login cc-nbx-desktop-only ${activePage === 'login' ? 'active' : ''}`}
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  aria-current={activePage === 'register' ? 'page' : undefined}
                  className={`cc-nbx-btn-signup cc-nbx-desktop-only ${activePage === 'register' ? 'active' : ''}`}
                >
                  Sign up
                </Link>
              </>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              className="cc-nbx-hamburger"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="ccMobileNavDrawer"
              onClick={(e) => {
                e.stopPropagation();
                setThemeMenuOpen(false);
                setDropdownOpen(false);
                setMobileOpen((o) => !o);
              }}
            >
              {mobileOpen ? <X size={20} strokeWidth={2.2} aria-hidden="true" /> : <Menu size={20} strokeWidth={2.2} aria-hidden="true" />}
            </button>
          </div>
        </nav>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="cc-nbx-drawer" id="ccMobileNavDrawer" role="dialog" aria-label="Mobile navigation">
            <ul className="cc-nbx-drawer-links">
              {navItems.map((item) => {
                const { Icon } = item;
                const disabled = pages[item.key] === false;
                const isActive = activePage === item.key;
                return (
                  <li key={item.key}>
                    <Link
                      to={item.to}
                      aria-current={isActive ? 'page' : undefined}
                      className={`cc-nbx-drawer-link ${isActive ? 'active' : ''} ${disabled ? 'nav-disabled' : ''}`}
                      onClick={(e) => handleNavClick(item, e)}
                    >
                      <Icon
                        size={18}
                        strokeWidth={isActive ? 2.25 : 1.95}
                        fill={isActive && item.fillOnActive ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="cc-nbx-drawer-sep" />

            <div className="cc-nbx-drawer-theme">
              <span className="cc-nbx-drawer-label">Appearance</span>
              <div className="cc-nbx-theme-pills">
                <button
                  type="button"
                  aria-pressed={theme === 'light'}
                  className={`cc-nbx-theme-pill ${theme === 'light' ? 'active' : ''}`}
                  onClick={() => setTheme('light')}
                >
                  <Sun size={15} strokeWidth={2.2} aria-hidden="true" />
                  Light
                </button>
                <button
                  type="button"
                  aria-pressed={theme === 'dark'}
                  className={`cc-nbx-theme-pill ${theme === 'dark' ? 'active' : ''}`}
                  onClick={() => setTheme('dark')}
                >
                  <Moon size={15} strokeWidth={2.1} aria-hidden="true" />
                  Dark
                </button>
              </div>
            </div>

            <div className="cc-nbx-drawer-sep" />

            {isLoggedIn ? (
              <div className="cc-nbx-drawer-auth">
                <Link
                  to="/profile"
                  className={`cc-nbx-btn-login cc-nbx-drawer-profile ${activePage === 'profile' ? 'active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="profile-avatar">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={fullName} className="cc-avatar-img" />
                    ) : (
                      initials
                    )}
                  </span>
                  <span>Profile</span>
                </Link>
                <button
                  type="button"
                  className="cc-nbx-drawer-logout"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                >
                  <LogOut size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>Log out</span>
                </button>
              </div>
            ) : (
              <div className="cc-nbx-drawer-auth">
                <Link
                  to="/login"
                  className="cc-nbx-btn-login"
                  onClick={() => setMobileOpen(false)}
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="cc-nbx-btn-signup"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
