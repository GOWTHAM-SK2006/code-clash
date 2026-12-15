import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

export default function Navbar({ activePage }) {
  const { user, isLoggedIn, logout, platformSettings } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('alerts');
  const [friendNotifs, setFriendNotifs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [alertCount, setAlertCount] = useState(0);
  const [acceptingId, setAcceptingId] = useState(null);
  const wrapRef = useRef(null);
  const themeWrapRef = useRef(null);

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

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (themeWrapRef.current && !themeWrapRef.current.contains(e.target)) {
        setThemeMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('click', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('click', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markNotificationsRead();
      refreshAllNotifications();
    } catch {}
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
        {
          key: 'dashboard',
          to: '/dashboard',
          label: 'Dashboard',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3l9 8h-3v9h-5v-6H11v6H6v-9H3l9-8z" />
            </svg>
          ),
        },
        {
          key: 'battle',
          to: '/battle-mode',
          label: 'Battle',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14.5 17.5L3 6V3h3l11.5 11.5" />
              <path d="M13 19l6-6" />
              <path d="M16 16l4 4" />
              <path d="M19 21l2-2" />
            </svg>
          ),
        },
        {
          key: 'events',
          to: '/events',
          label: 'Events',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          ),
        },
        {
          key: 'leaderboard',
          to: '/leaderboard',
          label: 'Leaderboard',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
            </svg>
          ),
        },
        {
          key: 'friends',
          to: '/friends',
          label: 'Friends',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          ),
        },
      ]
    : [
        {
          key: 'home',
          to: '/',
          label: 'Home',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3l9 8h-3v9h-5v-6H11v6H6v-9H3l9-8z" />
            </svg>
          ),
        },
        {
          key: 'battle',
          to: '/battle-mode',
          label: 'Battle',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14.5 17.5L3 6V3h3l11.5 11.5" />
              <path d="M13 19l6-6" />
              <path d="M16 16l4 4" />
              <path d="M19 21l2-2" />
            </svg>
          ),
        },
        {
          key: 'events',
          to: '/events',
          label: 'Events',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          ),
        },
        {
          key: 'leaderboard',
          to: '/leaderboard',
          label: 'Leaderboard',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
            </svg>
          ),
        },
        {
          key: 'about',
          to: '/about',
          label: 'About',
          icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          ),
        },
      ];

  return (
    <nav className="navbar" id="navbar">
      <Link to="/" className="logo">
        ⚡ Code<span>Clash</span>
      </Link>

      <ul className="nav-links">
        {navItems.map((item) => {
          const disabled = pages[item.key] === false;
          return (
            <li key={item.key}>
              <Link
                to={item.to}
                className={`cc-nav-link ${activePage === item.key ? 'active' : ''} ${disabled ? 'nav-disabled' : ''}`}
                title={disabled ? 'Temporarily Offline' : undefined}
                onClick={(e) => {
                  if (disabled) e.preventDefault();
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="nav-auth">
        <div className={`cc-theme-wrap ${themeMenuOpen ? 'open' : ''}`} ref={themeWrapRef}>
          <button
            type="button"
            className="cc-theme-btn"
            aria-label="Theme"
            aria-haspopup="menu"
            aria-expanded={themeMenuOpen}
            title="Switch theme"
            onClick={(e) => {
              e.stopPropagation();
              setDropdownOpen(false);
              setThemeMenuOpen((o) => !o);
            }}
          >
            {theme === 'light' ? '☀️' : '🌙'}
          </button>

          {themeMenuOpen && (
            <div className="cc-theme-dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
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
                <span>☀️ Light Mode</span>
                {theme === 'light' && <span className="cc-theme-check">✓</span>}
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
                <span>🌙 Dark Mode</span>
                {theme === 'dark' && <span className="cc-theme-check">✓</span>}
              </button>
            </div>
          )}
        </div>

        {isLoggedIn ? (
          <>
            <div className={`notification-wrap ${dropdownOpen ? 'open' : ''}`} id="friendNotificationWrap" ref={wrapRef}>
              <button
                className="notification-bell"
                id="friendNotificationBell"
                aria-label="Notifications"
                title="Notifications"
                onClick={(e) => {
                  e.stopPropagation();
                  setDropdownOpen((o) => !o);
                }}
              >
                🔔
                <span className={`notification-badge ${totalCount > 0 ? '' : 'hidden'}`} id="friendNotificationBadge">
                  {totalCount > 99 ? '99+' : totalCount}
                </span>
              </button>

              <div className="notification-dropdown" id="friendNotificationDropdown" onClick={(e) => e.stopPropagation()}>
                <div className="notification-header">
                  <h3>Notifications</h3>
                  <button
                    className="icon-logout-btn"
                    id="closeNotifBtn"
                    style={{ width: '28px', height: '28px', fontSize: '0.8rem' }}
                    onClick={() => setDropdownOpen(false)}
                  >
                    ✕
                  </button>
                </div>

                <div className="notification-tabs">
                  <button
                    className={`notification-tab ${activeTab === 'alerts' ? 'active' : ''}`}
                    onClick={() => setActiveTab('alerts')}
                  >
                    📢 Alerts
                  </button>
                  <button
                    className={`notification-tab ${activeTab === 'friends' ? 'active' : ''}`}
                    onClick={() => setActiveTab('friends')}
                  >
                    👥 Requests
                  </button>
                </div>

                {activeTab === 'alerts' ? (
                  <div className="notification-list" id="notifContentAlerts">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">
                        <div className="notification-empty-icon">🔔</div>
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
                            <div className="notification-item-title">{n.title}</div>
                            <div className="notification-item-msg">{n.message}</div>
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
                        <div className="notification-empty-icon">👥</div>
                        <div className="notification-empty-text">No pending friend requests</div>
                      </div>
                    ) : (
                      friendNotifs.map((item) => (
                        <div key={item.requestId} className="notification-item">
                          <div className="notification-icon">👤</div>
                          <div className="notification-content">
                            <div className="notification-item-title">
                              {item.fromDisplayName || item.fromUsername || 'Coder'}
                            </div>
                            <div className="notification-item-msg">Sent you a friend request</div>
                            <div className="notification-item-time">{timeAgo(item.createdAt)}</div>
                          </div>
                          <button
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
                    <button id="markAllReadBtn" className="clear-all-btn" onClick={handleMarkAllRead}>
                      ✓ Mark All as Read
                    </button>
                  </div>
                )}
              </div>
            </div>

            <Link to="/profile" className="profile-chip">
              <span className="profile-avatar">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={fullName} className="cc-avatar-img" />
                ) : (
                  initials
                )}
              </span>
              <span>Profile</span>
            </Link>

            <button onClick={logout} className="icon-logout-btn" aria-label="Logout" title="Logout">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-ghost">
              Log in
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

