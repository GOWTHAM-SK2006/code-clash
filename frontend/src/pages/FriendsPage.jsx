import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import {
  ArrowRight,
  Check,
  Clock,
  Crown,
  Lock,
  Mail,
  MessageCircle,
  Search,
  Send,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api, WS_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';

const MAX_FRIENDS = 3;

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)',
  'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)',
  'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
  'linear-gradient(135deg, #0d9488 0%, #115e59 100%)',
  'linear-gradient(135deg, #be185d 0%, #831843 100%)',
  'linear-gradient(135deg, #4338ca 0%, #312e81 100%)',
];

function getAvatarBg(key = '') {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

function formatMsgTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatConvTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function EmptyInboxArt() {
  return (
    <svg width="78" height="62" viewBox="0 0 92 74" fill="none" aria-hidden="true" className="cc-frx-empty-svg">
      {/* Accent Burst Lines */}
      <path d="M24 22L17 15" stroke="#FF9B3D" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M68 22L75 15" stroke="#FF9B3D" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M46 16V8" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M18 35L11 33" stroke="#C4B5FD" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M74 35L81 33" stroke="#C4B5FD" strokeWidth="2.8" strokeLinecap="round" />
      {/* Inbox Base */}
      <path
        d="M23 29C23 26.2 25.2 24 28 24H64C66.8 24 69 26.2 69 29L73 46V59C73 62.3 70.3 65 67 65H25C21.7 65 19 62.3 19 59V46L23 29Z"
        fill="url(#frxInboxBody)"
      />
      {/* Inner Slot */}
      <path d="M26.5 29H65.5L68.5 45H55C54 49 50.4 52 46 52C41.6 52 38 49 37 45H23.5L26.5 29Z" fill="#EFE7FF" />
      {/* Subtle Paper Edge */}
      <rect x="31" y="34" width="30" height="4" rx="2" fill="#FFFFFF" opacity="0.9" />
      {/* Bottom Shading */}
      <path
        d="M19 46H37C38 50.5 41.6 53.5 46 53.5C50.4 53.5 54 50.5 55 46H73V59C73 62.3 70.3 65 67 65H25C21.7 65 19 62.3 19 59V46Z"
        fill="url(#frxInboxFront)"
      />
      <defs>
        <linearGradient id="frxInboxBody" x1="19" y1="24" x2="73" y2="65" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="frxInboxFront" x1="19" y1="46" x2="73" y2="65" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9061F9" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function UserAvatar({ name, username, avatarUrl, size = 44, isOnline }) {
  const [failed, setFailed] = useState(false);
  const label = (name || username || 'U').trim();
  const initial = label.charAt(0).toUpperCase();
  const showImg = Boolean(avatarUrl) && !failed;

  return (
    <span className="cc-frx-avatar-wrap" style={{ width: size, height: size }}>
      <span
        className="cc-frx-avatar"
        style={{
          width: size,
          height: size,
          fontSize: Math.round(size * 0.42),
          background: showImg ? 'transparent' : getAvatarBg(username || label),
        }}
      >
        {showImg ? (
          <img
            src={avatarUrl}
            alt={label}
            className="cc-avatar-img"
            onError={() => setFailed(true)}
          />
        ) : (
          initial
        )}
      </span>
      {typeof isOnline === 'boolean' && (
        <span
          className={`cc-frx-status-dot ${isOnline ? 'is-online' : 'is-offline'}`}
          title={isOnline ? 'Online' : 'Offline'}
        />
      )}
    </span>
  );
}

export default function FriendsPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(() => {
    const cached = api.peekCache('/friends/overview');
    return (
      cached || {
        friends: [],
        receivedRequests: [],
        sentRequests: [],
        allUsers: [],
      }
    );
  });
  const [activeTab, setActiveTab] = useState('squad');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);
  const [loading, setLoading] = useState(() => !api.peekCache('/friends/overview'));
  const [errorMsg, setErrorMsg] = useState('');
  const [busyKey, setBusyKey] = useState('');

  const searchInputRef = useRef(null);

  // 1-to-1 Friend Chat & Messages Tab State
  const [conversations, setConversations] = useState(() => api.peekCache('/messages/conversations') || []);
  const [convLoading, setConvLoading] = useState(() => !api.peekCache('/messages/conversations'));
  const [convSearch, setConvSearch] = useState('');
  const [activeChatFriend, setActiveChatFriend] = useState(null);
  const activeChatFriendRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    activeChatFriendRef.current = activeChatFriend;
  }, [activeChatFriend]);

  const showMessage = (text, type = 'success') => {
    setAlertMsg({ text, type });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  const loadOverview = useCallback(async () => {
    try {
      const data = await api.getFriendsOverview();
      const nextFriends = data.friends || [];
      setOverview({
        friends: nextFriends,
        receivedRequests: data.receivedRequests || [],
        sentRequests: data.sentRequests || [],
        allUsers: data.allUsers || [],
      });
      setActiveChatFriend((prev) => {
        if (!prev) return null;
        return nextFriends.find((f) => f.userId === prev.userId) || null;
      });
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message || 'Could not load squad data');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const list = await api.getConversations();
      setConversations(Array.isArray(list) ? list : []);
    } catch {
      // Keep existing conversations if transient error occurs
    } finally {
      setConvLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    loadConversations();
    const onUpdated = () => {
      loadOverview();
      loadConversations();
    };
    window.addEventListener('cc:friendsUpdated', onUpdated);
    return () => window.removeEventListener('cc:friendsUpdated', onUpdated);
  }, [loadOverview, loadConversations]);

  // Global per-user WebSocket subscription for live conversation list & unread badges
  useEffect(() => {
    if (!user?.userId) return;

    const topic = `/topic/user/${user.userId}/messages`;
    const client = new Client({
      webSocketFactory: () => new SockJS(WS_BASE),
      reconnectDelay: 5000,
      debug: () => {},
      onConnect: () => {
        client.subscribe(topic, (frame) => {
          try {
            const incoming = JSON.parse(frame.body);
            const isCurrentlyOpen = activeChatFriendRef.current?.userId === incoming.senderId;
            if (isCurrentlyOpen) {
              api.markMessagesRead(incoming.senderId).catch(() => {});
            }
            setConversations((prev) => {
              const exists = prev.some((c) => c.friendId === incoming.senderId);
              if (!exists) {
                loadConversations();
                return prev;
              }
              const updated = prev.map((c) =>
                c.friendId === incoming.senderId
                  ? {
                      ...c,
                      lastMessage: incoming.content,
                      lastMessageSenderId: incoming.senderId,
                      lastMessageAt: incoming.createdAt,
                      unreadCount: isCurrentlyOpen ? 0 : (c.unreadCount || 0) + 1,
                    }
                  : c
              );
              return updated.sort((a, b) => {
                if (!a.lastMessageAt && !b.lastMessageAt) return 0;
                if (!a.lastMessageAt) return 1;
                if (!b.lastMessageAt) return -1;
                return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
              });
            });
          } catch {}
        });
      },
    });

    client.activate();
    return () => {
      try {
        client.deactivate();
      } catch {}
    };
  }, [user?.userId, loadConversations]);

  // Load conversation when a friend chat is opened
  useEffect(() => {
    if (!activeChatFriend) {
      setMessages([]);
      setChatError('');
      return;
    }

    let cancelled = false;
    setChatLoading(true);
    setChatError('');

    api
      .getConversation(activeChatFriend.userId)
      .then((list) => {
        if (!cancelled) {
          setMessages(Array.isArray(list) ? list : []);
          setConversations((prev) =>
            prev.map((c) => (c.friendId === activeChatFriend.userId ? { ...c, unreadCount: 0 } : c))
          );
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setChatError(err.message || 'Could not load conversation');
        }
      })
      .finally(() => {
        if (!cancelled) setChatLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeChatFriend?.userId]);

  // Real-time WebSocket subscription for active 1-to-1 chat
  useEffect(() => {
    if (!activeChatFriend || !user?.userId) return;

    const minId = Math.min(user.userId, activeChatFriend.userId);
    const maxId = Math.max(user.userId, activeChatFriend.userId);
    const topic = `/topic/chat/${minId}-${maxId}`;

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_BASE),
      reconnectDelay: 5000,
      debug: () => {},
      onConnect: () => {
        client.subscribe(topic, (frame) => {
          try {
            const incoming = JSON.parse(frame.body);
            setMessages((prev) => {
              if (prev.some((m) => m.id === incoming.id)) return prev;
              return [...prev, incoming];
            });
          } catch {}
        });
      },
    });

    client.activate();

    return () => {
      try {
        client.deactivate();
      } catch {}
    };
  }, [activeChatFriend?.userId, user?.userId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activeChatFriend || !messageInput.trim() || sendingMsg) return;

    const content = messageInput.trim();
    setSendingMsg(true);
    setChatError('');
    try {
      const saved = await api.sendMessage(activeChatFriend.userId, content);
      setMessages((prev) => {
        if (prev.some((m) => m.id === saved.id)) return prev;
        return [...prev, saved];
      });
      setConversations((prev) => {
        const updated = prev.map((c) =>
          c.friendId === activeChatFriend.userId
            ? {
                ...c,
                lastMessage: saved.content,
                lastMessageSenderId: saved.senderId,
                lastMessageAt: saved.createdAt,
                unreadCount: 0,
              }
            : c
        );
        return updated.sort((a, b) => {
          if (!a.lastMessageAt && !b.lastMessageAt) return 0;
          if (!a.lastMessageAt) return 1;
          if (!b.lastMessageAt) return -1;
          return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
        });
      });
      setMessageInput('');
    } catch (err) {
      setChatError(err.message || 'Failed to send message');
    } finally {
      setSendingMsg(false);
    }
  };

  const friends = overview.friends;
  const received = overview.receivedRequests;
  const sent = overview.sentRequests;
  const allUsers = overview.allUsers;
  const limitReached = friends.length >= MAX_FRIENDS;

  const userAvatarMap = useMemo(() => {
    const map = new Map();
    for (const u of allUsers) {
      map.set(u.userId, u.avatarUrl || null);
    }
    for (const f of friends) {
      if (f.avatarUrl) map.set(f.userId, f.avatarUrl);
    }
    return map;
  }, [allUsers, friends]);

  const handleAction = async (key, fn, successText) => {
    setBusyKey(key);
    try {
      await fn();
      if (successText) showMessage(successText, 'success');
      await Promise.all([loadOverview(), loadConversations()]);
      window.dispatchEvent(new CustomEvent('cc:friendsUpdated'));
    } catch (err) {
      showMessage(err.message || 'Action failed', 'error');
    } finally {
      setBusyKey('');
    }
  };

  const focusSearch = () => {
    setShowAllSuggestions(true);
    setTimeout(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredUsers = useMemo(() => {
    if (!q && !showAllSuggestions) return [];
    return allUsers.filter((u) => {
      if (!q) return true;
      return (
        String(u.displayName || '').toLowerCase().includes(q) ||
        String(u.username || '').toLowerCase().includes(q)
      );
    });
  }, [allUsers, q, showAllSuggestions]);

  const suggestedUsers = useMemo(
    () => allUsers.filter((u) => u.relation === 'NONE'),
    [allUsers]
  );

  const visibleSuggestions = showAllSuggestions ? suggestedUsers : suggestedUsers.slice(0, 3);

  const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  const filteredConversations = conversations.filter((c) => {
    const cq = convSearch.trim().toLowerCase();
    if (!cq) return true;
    return (
      String(c.username || '').toLowerCase().includes(cq) ||
      String(c.displayName || '').toLowerCase().includes(cq)
    );
  });

  const renderUserRelationAction = (u) => {
    if (u.relation === 'FRIEND') {
      return (
        <span className="cc-frx-chip-btn is-friends">
          <Check size={13} aria-hidden="true" /> Friends
        </span>
      );
    }
    if (u.relation === 'SENT') {
      if (u.requestId) {
        return (
          <button
            type="button"
            className="cc-frx-chip-btn is-danger"
            disabled={busyKey === `cancel-${u.requestId}`}
            onClick={() =>
              handleAction(
                `cancel-${u.requestId}`,
                () => api.cancelFriendRequest(u.requestId),
                'Friend request cancelled'
              )
            }
          >
            <X size={13} aria-hidden="true" /> Cancel
          </button>
        );
      }
      return (
        <span className="cc-frx-chip-btn is-pending">
          <Clock size={13} aria-hidden="true" /> Sent
        </span>
      );
    }
    if (u.relation === 'RECEIVED') {
      return (
        <div className="cc-frx-inline-btns">
          <button
            type="button"
            className="cc-frx-chip-btn is-accept"
            disabled={limitReached || busyKey === `accept-${u.requestId}`}
            onClick={() =>
              handleAction(
                `accept-${u.requestId}`,
                () => api.acceptFriendRequest(u.requestId),
                'Friend request accepted'
              )
            }
          >
            <Check size={13} aria-hidden="true" /> Accept
          </button>
          <button
            type="button"
            className="cc-frx-chip-btn is-danger"
            disabled={busyKey === `reject-${u.requestId}`}
            onClick={() =>
              handleAction(
                `reject-${u.requestId}`,
                () => api.rejectFriendRequest(u.requestId),
                'Friend request rejected'
              )
            }
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        className="cc-frx-chip-btn is-add"
        disabled={limitReached || busyKey === `add-${u.userId}`}
        onClick={() =>
          handleAction(
            `add-${u.userId}`,
            () => api.sendFriendRequest(u.userId),
            'Friend request sent successfully'
          )
        }
      >
        <UserPlus size={14} aria-hidden="true" />
        <span>{busyKey === `add-${u.userId}` ? '...' : limitReached ? 'Full' : 'Add'}</span>
      </button>
    );
  };

  return (
    <div className="cc-frx-page">
      {/* Decorative Pastel Top Wave */}
      <div className="cc-frx-wave-top" aria-hidden="true">
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path
            d="M0 100 C240 215, 520 55, 860 150 C1140 220, 1320 75, 1440 120 L1440 240 L0 240 Z"
            fill="url(#frxWaveTopGrad)"
          />
          <defs>
            <linearGradient id="frxWaveTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#efe7ff" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#fff2e6" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#e8dcff" stopOpacity="0.9" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <Navbar activePage="friends" />

      <main className="page-content cc-frx-main">
        <PageContainer className="cc-frx-container">
          {/* Hero Section */}
          <header className="cc-frx-hero">
            <div className="cc-frx-hero-left">
              <span className="cc-frx-pill">
                <Users size={14} aria-hidden="true" />
                <span>Squad &amp; Friends</span>
              </span>
              <h1 className="cc-frx-title">
                Squad &amp; <span>Friends</span>
              </h1>
              <p className="cc-frx-subtitle">
                Build your squad, add friends, chat and compete together in team battles.
              </p>
              <div className="cc-frx-accent-bar" />
            </div>

            <div className="cc-frx-hero-art">
              <img
                src="/images/friends-squad-hero.png"
                alt="Three diverse developers celebrating coding battles together with a laptop and golden trophy"
                className="cc-frx-hero-img"
              />
            </div>

            <div className="cc-frx-hero-cta">
              <button
                type="button"
                className="cc-frx-add-btn"
                disabled={limitReached}
                onClick={focusSearch}
              >
                {limitReached ? <Lock size={17} aria-hidden="true" /> : <UserPlus size={18} aria-hidden="true" />}
                <span>{limitReached ? 'Squad Full' : 'Add Friend'}</span>
              </button>
            </div>
          </header>

          {alertMsg && (
            <div
              className={`cc-frx-toast ${alertMsg.type === 'error' ? 'is-error' : 'is-success'}`}
              role="status"
            >
              <span>{alertMsg.text}</span>
              <button type="button" onClick={() => setAlertMsg(null)} aria-label="Dismiss notification">
                <X size={14} />
              </button>
            </div>
          )}

          {/* Main 2-Column Layout: Left Workspace + Right Sidebar */}
          <div className="cc-frx-layout">
            {/* LEFT: 3 Stats + Tabs + Active Tab Panel + Chat Window */}
            <div className="cc-frx-primary">
              {/* 3 Statistics Cards */}
              <section className="cc-frx-stats-grid" aria-label="Squad statistics">
                <article className="cc-frx-stat-card cc-frx-stat-purple">
                  <span className="cc-frx-stat-icon">
                    <Users size={26} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <div className="cc-frx-stat-meta">
                    <strong>{friends.length}</strong>
                    <span>Squad Members</span>
                  </div>
                </article>

                <article className="cc-frx-stat-card cc-frx-stat-orange">
                  <span className="cc-frx-stat-icon">
                    <Mail size={25} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <div className="cc-frx-stat-meta">
                    <strong>{received.length}</strong>
                    <span>Incoming Requests</span>
                  </div>
                </article>

                <article className="cc-frx-stat-card cc-frx-stat-indigo">
                  <span className="cc-frx-stat-icon">
                    <Send size={24} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <div className="cc-frx-stat-meta">
                    <strong>{sent.length}</strong>
                    <span>Sent Requests</span>
                  </div>
                </article>
              </section>

              {/* 4 Pill Navigation Tabs */}
              <div className="cc-frx-tabs" role="tablist" aria-label="Friends sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'squad'}
                  className={`cc-frx-tab ${activeTab === 'squad' ? 'active' : ''}`}
                  onClick={() => setActiveTab('squad')}
                >
                  <Users size={16} aria-hidden="true" />
                  <span>Your Squad</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'received'}
                  className={`cc-frx-tab ${activeTab === 'received' ? 'active' : ''}`}
                  onClick={() => setActiveTab('received')}
                >
                  <Mail size={16} aria-hidden="true" />
                  <span>Received ({received.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'sent'}
                  className={`cc-frx-tab ${activeTab === 'sent' ? 'active' : ''}`}
                  onClick={() => setActiveTab('sent')}
                >
                  <Send size={15} aria-hidden="true" />
                  <span>Sent ({sent.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'messages'}
                  className={`cc-frx-tab ${activeTab === 'messages' ? 'active' : ''}`}
                  onClick={() => setActiveTab('messages')}
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>Messages</span>
                  {totalUnread > 0 && <span className="cc-frx-tab-badge">{totalUnread}</span>}
                </button>
              </div>

              {/* Active Tab Panel */}
              <section className="cc-frx-panel">
                {loading ? (
                  <div className="cc-frx-loading">
                    <div className="loading-spinner" />
                    <span>Loading squad data...</span>
                  </div>
                ) : errorMsg ? (
                  <div className="cc-frx-empty">
                    <Users size={30} aria-hidden="true" />
                    <h3>Could not load squad data</h3>
                    <p>{errorMsg}</p>
                    <button type="button" className="cc-frx-chip-btn is-add" onClick={loadOverview}>
                      Retry
                    </button>
                  </div>
                ) : activeTab === 'squad' ? (
                  <>
                    <div className="cc-frx-panel-head">
                      <h2>
                        <Users size={20} className="is-purple" aria-hidden="true" />
                        <span>Your Squad</span>
                      </h2>
                      <span className="cc-frx-capacity-pill">
                        {friends.length} / {MAX_FRIENDS} Members
                      </span>
                    </div>

                    {friends.length === 0 ? (
                      <div className="cc-frx-empty">
                        <Users size={32} aria-hidden="true" />
                        <h3>No squad members yet</h3>
                        <p>Search in Find Friends or click Add Friend to recruit your coding duo.</p>
                      </div>
                    ) : (
                      <div className="cc-frx-member-list">
                        {friends.map((friend) => {
                          const isChatting = activeChatFriend?.userId === friend.userId;
                          return (
                            <article
                              key={friend.userId}
                              className={`cc-frx-member-row ${isChatting ? 'is-active' : ''}`}
                            >
                              <div className="cc-frx-member-left">
                                <UserAvatar
                                  name={friend.displayName}
                                  username={friend.username}
                                  avatarUrl={friend.avatarUrl}
                                  size={48}
                                  isOnline={Boolean(friend.isOnline)}
                                />
                                <div className="cc-frx-member-meta">
                                  <strong>{friend.displayName || friend.username}</strong>
                                  <span>
                                    @{friend.username}
                                    <span className={`cc-frx-dot-text ${friend.isOnline ? 'is-online' : ''}`}>
                                      <i />
                                      {friend.isOnline ? 'Online' : 'Offline'}
                                    </span>
                                  </span>
                                </div>
                                <span className="cc-frx-role-badge">
                                  <Crown size={14} strokeWidth={2.3} aria-hidden="true" />
                                  <span>Squad Member</span>
                                </span>
                              </div>

                              <div className="cc-frx-member-actions">
                                <button
                                  type="button"
                                  className={`cc-frx-chat-btn ${isChatting ? 'active' : ''}`}
                                  onClick={() => setActiveChatFriend(isChatting ? null : friend)}
                                >
                                  <MessageCircle size={15} aria-hidden="true" />
                                  <span>Chat</span>
                                </button>
                                <button
                                  type="button"
                                  className="cc-frx-remove-btn"
                                  disabled={busyKey === `remove-${friend.userId}`}
                                  onClick={() =>
                                    handleAction(
                                      `remove-${friend.userId}`,
                                      () => api.removeFriend(friend.userId),
                                      'Removed from squad'
                                    )
                                  }
                                >
                                  <X size={15} aria-hidden="true" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : activeTab === 'received' ? (
                  <>
                    <div className="cc-frx-panel-head">
                      <h2>
                        <Mail size={20} className="is-orange" aria-hidden="true" />
                        <span>Received Requests</span>
                      </h2>
                      <span className="cc-frx-capacity-pill">{received.length} Pending</span>
                    </div>

                    {received.length === 0 ? (
                      <div className="cc-frx-empty">
                        <EmptyInboxArt />
                        <h3>No incoming requests</h3>
                        <p>When someone sends you a friend request, it will appear here.</p>
                      </div>
                    ) : (
                      <div className="cc-frx-member-list">
                        {received.map((req) => (
                          <article key={req.requestId} className="cc-frx-req-row">
                            <div className="cc-frx-member-left">
                              <UserAvatar
                                name={req.fromDisplayName}
                                username={req.fromUsername}
                                avatarUrl={userAvatarMap.get(req.fromUserId)}
                                size={44}
                              />
                              <div className="cc-frx-member-meta">
                                <strong>{req.fromDisplayName || req.fromUsername}</strong>
                                <span>@{req.fromUsername}</span>
                              </div>
                            </div>
                            <div className="cc-frx-member-actions">
                              <button
                                type="button"
                                className="cc-frx-chip-btn is-accept"
                                disabled={limitReached || busyKey === `accept-${req.requestId}`}
                                onClick={() =>
                                  handleAction(
                                    `accept-${req.requestId}`,
                                    () => api.acceptFriendRequest(req.requestId),
                                    'Friend request accepted'
                                  )
                                }
                              >
                                <Check size={14} aria-hidden="true" />
                                <span>{limitReached ? 'Limit Reached' : 'Accept'}</span>
                              </button>
                              <button
                                type="button"
                                className="cc-frx-remove-btn"
                                disabled={busyKey === `reject-${req.requestId}`}
                                onClick={() =>
                                  handleAction(
                                    `reject-${req.requestId}`,
                                    () => api.rejectFriendRequest(req.requestId),
                                    'Friend request rejected'
                                  )
                                }
                              >
                                <X size={14} aria-hidden="true" />
                                <span>Reject</span>
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </>
                ) : activeTab === 'sent' ? (
                  <>
                    <div className="cc-frx-panel-head">
                      <h2>
                        <Send size={19} className="is-indigo" aria-hidden="true" />
                        <span>Sent Requests</span>
                      </h2>
                      <span className="cc-frx-capacity-pill">{sent.length} Pending</span>
                    </div>

                    {sent.length === 0 ? (
                      <div className="cc-frx-empty">
                        <Clock size={32} aria-hidden="true" />
                        <h3>No sent requests</h3>
                        <p>Find players on the right to invite them to your squad.</p>
                      </div>
                    ) : (
                      <div className="cc-frx-member-list">
                        {sent.map((req) => (
                          <article key={req.requestId} className="cc-frx-req-row">
                            <div className="cc-frx-member-left">
                              <UserAvatar
                                name={req.toDisplayName}
                                username={req.toUsername}
                                avatarUrl={userAvatarMap.get(req.toUserId)}
                                size={44}
                              />
                              <div className="cc-frx-member-meta">
                                <strong>{req.toDisplayName || req.toUsername}</strong>
                                <span>@{req.toUsername}</span>
                              </div>
                            </div>
                            <div className="cc-frx-member-actions">
                              <span className="cc-frx-chip-btn is-pending">
                                <Clock size={13} aria-hidden="true" /> Pending
                              </span>
                              <button
                                type="button"
                                className="cc-frx-remove-btn"
                                disabled={busyKey === `cancel-${req.requestId}`}
                                onClick={() =>
                                  handleAction(
                                    `cancel-${req.requestId}`,
                                    () => api.cancelFriendRequest(req.requestId),
                                    'Friend request cancelled'
                                  )
                                }
                              >
                                <X size={14} aria-hidden="true" />
                                <span>Cancel</span>
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="cc-frx-panel-head">
                      <h2>
                        <MessageCircle size={20} className="is-purple" aria-hidden="true" />
                        <span>Messages</span>
                      </h2>
                      <span className="cc-frx-capacity-pill">
                        {conversations.length} Conversations
                      </span>
                    </div>

                    <div className="cc-frx-search-box is-wide">
                      <Search size={16} aria-hidden="true" />
                      <input
                        type="text"
                        placeholder="Search conversations by username..."
                        value={convSearch}
                        onChange={(e) => setConvSearch(e.target.value)}
                      />
                    </div>

                    {convLoading ? (
                      <div className="cc-frx-loading">
                        <div className="loading-spinner" />
                        <span>Loading conversations...</span>
                      </div>
                    ) : conversations.length === 0 ? (
                      <div className="cc-frx-empty">
                        <MessageCircle size={32} aria-hidden="true" />
                        <h3>No conversations yet</h3>
                        <p>Add squad friends to start chatting in real time.</p>
                      </div>
                    ) : filteredConversations.length === 0 ? (
                      <div className="cc-frx-empty">
                        <Search size={28} aria-hidden="true" />
                        <h3>No matching conversations</h3>
                        <p>Try searching by another username.</p>
                      </div>
                    ) : (
                      <div className="cc-frx-conv-list">
                        {filteredConversations.map((conv) => {
                          const isChatting = activeChatFriend?.userId === conv.friendId;
                          const isSentByMe = conv.lastMessageSenderId === user?.userId;
                          const preview = conv.lastMessage
                            ? `${isSentByMe ? 'You: ' : ''}${conv.lastMessage}`
                            : 'No messages yet — say hello!';
                          return (
                            <button
                              key={conv.friendId}
                              type="button"
                              className={`cc-frx-conv-row ${isChatting ? 'is-active' : ''} ${
                                conv.unreadCount > 0 ? 'has-unread' : ''
                              }`}
                              onClick={() =>
                                setActiveChatFriend({
                                  userId: conv.friendId,
                                  username: conv.username,
                                  displayName: conv.displayName,
                                  avatarUrl: conv.avatarUrl || userAvatarMap.get(conv.friendId) || null,
                                  isOnline: conv.isOnline,
                                })
                              }
                            >
                              <div className="cc-frx-member-left">
                                <UserAvatar
                                  name={conv.displayName}
                                  username={conv.username}
                                  avatarUrl={conv.avatarUrl || userAvatarMap.get(conv.friendId)}
                                  size={44}
                                  isOnline={Boolean(conv.isOnline)}
                                />
                                <div className="cc-frx-member-meta">
                                  <div className="cc-frx-conv-name-line">
                                    <strong>{conv.displayName || conv.username}</strong>
                                    <small>@{conv.username}</small>
                                  </div>
                                  <span className="cc-frx-conv-preview">{preview}</span>
                                </div>
                              </div>
                              <div className="cc-frx-conv-meta">
                                {conv.lastMessageAt && (
                                  <time>{formatConvTime(conv.lastMessageAt)}</time>
                                )}
                                {conv.unreadCount > 0 && (
                                  <span className="cc-frx-unread-pill">{conv.unreadCount}</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </section>

              {/* Active 1-to-1 Friend Chat Panel */}
              {activeChatFriend && (
                <section className="cc-frx-chat-card" aria-label="Friend Chat">
                  <header className="cc-frx-chat-head">
                    <div className="cc-frx-member-left">
                      <UserAvatar
                        name={activeChatFriend.displayName}
                        username={activeChatFriend.username}
                        avatarUrl={activeChatFriend.avatarUrl || userAvatarMap.get(activeChatFriend.userId)}
                        size={40}
                        isOnline={Boolean(activeChatFriend.isOnline)}
                      />
                      <div className="cc-frx-member-meta">
                        <strong>{activeChatFriend.displayName || activeChatFriend.username}</strong>
                        <span>
                          @{activeChatFriend.username} • {activeChatFriend.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="cc-frx-chat-close"
                      onClick={() => setActiveChatFriend(null)}
                      aria-label="Close chat"
                    >
                      <X size={16} />
                    </button>
                  </header>

                  <div className="cc-frx-chat-body">
                    {chatLoading ? (
                      <div className="cc-frx-chat-empty">Loading conversation...</div>
                    ) : chatError ? (
                      <div className="cc-frx-chat-empty is-error">{chatError}</div>
                    ) : messages.length === 0 ? (
                      <div className="cc-frx-chat-empty">
                        No messages yet. Say hello to start the conversation!
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isSent =
                          msg.senderId === user?.userId || msg.senderUsername === user?.username;
                        return (
                          <div
                            key={msg.id}
                            className={`cc-frx-msg-wrap ${isSent ? 'is-sent' : 'is-recv'}`}
                          >
                            <div className={`cc-frx-bubble ${isSent ? 'is-sent' : 'is-recv'}`}>
                              <p>{msg.content}</p>
                              <time>{formatMsgTime(msg.createdAt)}</time>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  <form className="cc-frx-chat-form" onSubmit={handleSendMessage}>
                    <input
                      type="text"
                      placeholder={`Message ${activeChatFriend.displayName || activeChatFriend.username}...`}
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      maxLength={2000}
                      disabled={sendingMsg}
                    />
                    <button
                      type="submit"
                      className="cc-frx-send-btn"
                      disabled={sendingMsg || !messageInput.trim()}
                    >
                      <Send size={15} aria-hidden="true" />
                      <span>{sendingMsg ? '...' : 'Send'}</span>
                    </button>
                  </form>
                </section>
              )}
            </div>

            {/* RIGHT SIDEBAR: Find Friends + Friend Requests + People You May Know */}
            <aside className="cc-frx-sidebar" aria-label="Discover friends and requests">
              {/* Find Friends */}
              <section className="cc-frx-side-card">
                <div className="cc-frx-side-head">
                  <h2>
                    <Users size={18} className="is-purple" aria-hidden="true" />
                    <span>Find Friends</span>
                  </h2>
                </div>

                <div className="cc-frx-search-box">
                  <Search size={16} aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search by username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search friends by username"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="cc-frx-search-clear"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {(q || showAllSuggestions) && (
                  <div className="cc-frx-search-results">
                    {filteredUsers.length === 0 ? (
                      <p className="cc-frx-side-muted">No players match &ldquo;{searchQuery}&rdquo;.</p>
                    ) : (
                      filteredUsers.slice(0, 6).map((u) => (
                        <div key={u.userId} className="cc-frx-side-user">
                          <div className="cc-frx-side-user-left">
                            <UserAvatar
                              name={u.displayName}
                              username={u.username}
                              avatarUrl={u.avatarUrl}
                              size={36}
                              isOnline={typeof u.isOnline === 'boolean' ? u.isOnline : undefined}
                            />
                            <div className="cc-frx-side-user-meta">
                              <strong>{u.displayName || u.username}</strong>
                              <span>@{u.username}</span>
                            </div>
                          </div>
                          {renderUserRelationAction(u)}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </section>

              {/* Friend Requests Sidebar Card */}
              <section className="cc-frx-side-card">
                <div className="cc-frx-side-head">
                  <h2>
                    <Mail size={18} className="is-purple" aria-hidden="true" />
                    <span>Friend Requests</span>
                  </h2>
                  <span className="cc-frx-count-circle">{received.length}</span>
                </div>

                {received.length === 0 ? (
                  <div className="cc-frx-side-empty">
                    <EmptyInboxArt />
                    <strong>No friend requests yet</strong>
                    <p>When someone sends you a request, it will appear here.</p>
                  </div>
                ) : (
                  <div className="cc-frx-search-results">
                    {received.slice(0, 3).map((req) => (
                      <div key={req.requestId} className="cc-frx-side-user">
                        <div className="cc-frx-side-user-left">
                          <UserAvatar
                            name={req.fromDisplayName}
                            username={req.fromUsername}
                            avatarUrl={userAvatarMap.get(req.fromUserId)}
                            size={36}
                          />
                          <div className="cc-frx-side-user-meta">
                            <strong>{req.fromDisplayName || req.fromUsername}</strong>
                            <span>@{req.fromUsername}</span>
                          </div>
                        </div>
                        <div className="cc-frx-inline-btns">
                          <button
                            type="button"
                            className="cc-frx-chip-btn is-accept"
                            disabled={limitReached || busyKey === `accept-${req.requestId}`}
                            onClick={() =>
                              handleAction(
                                `accept-${req.requestId}`,
                                () => api.acceptFriendRequest(req.requestId),
                                'Friend request accepted'
                              )
                            }
                            aria-label={`Accept ${req.fromUsername}`}
                          >
                            <Check size={13} />
                          </button>
                          <button
                            type="button"
                            className="cc-frx-chip-btn is-danger"
                            disabled={busyKey === `reject-${req.requestId}`}
                            onClick={() =>
                              handleAction(
                                `reject-${req.requestId}`,
                                () => api.rejectFriendRequest(req.requestId),
                                'Friend request rejected'
                              )
                            }
                            aria-label={`Reject ${req.fromUsername}`}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                    {received.length > 3 && (
                      <button
                        type="button"
                        className="cc-frx-view-all"
                        onClick={() => setActiveTab('received')}
                      >
                        View all {received.length} requests <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                )}
              </section>

              {/* People You May Know (REAL backend users only) */}
              <section className="cc-frx-side-card">
                <div className="cc-frx-side-head">
                  <h2>
                    <Users size={18} className="is-purple" aria-hidden="true" />
                    <span>People You May Know</span>
                  </h2>
                  {suggestedUsers.length > 0 && (
                    <button
                      type="button"
                      className="cc-frx-view-all"
                      onClick={() => setShowAllSuggestions((v) => !v)}
                    >
                      {showAllSuggestions ? 'Show Less' : 'View All'}{' '}
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>

                {suggestedUsers.length === 0 ? (
                  <p className="cc-frx-side-muted">No new players to suggest right now.</p>
                ) : (
                  <div className="cc-frx-search-results">
                    {visibleSuggestions.map((u) => (
                      <div key={u.userId} className="cc-frx-side-user">
                        <div className="cc-frx-side-user-left">
                          <UserAvatar
                            name={u.displayName}
                            username={u.username}
                            avatarUrl={u.avatarUrl}
                            size={38}
                            isOnline={typeof u.isOnline === 'boolean' ? u.isOnline : undefined}
                          />
                          <div className="cc-frx-side-user-meta">
                            <strong>{u.displayName || u.username}</strong>
                            <span>@{u.username}</span>
                          </div>
                        </div>
                        {renderUserRelationAction(u)}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </aside>
          </div>
        </PageContainer>
      </main>

      {/* Bottom Pastel Wave Accent */}
      <div className="cc-frx-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 130" preserveAspectRatio="none">
          <path
            d="M0 45 C220 110, 460 15, 760 80 C1040 135, 1260 50, 1440 25 L1440 130 L0 130 Z"
            fill="url(#frxWaveBotGrad)"
          />
          <defs>
            <linearGradient id="frxWaveBotGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffc996" stopOpacity="0.62" />
              <stop offset="48%" stopColor="#e2d1ff" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#ffd7ad" stopOpacity="0.6" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}
