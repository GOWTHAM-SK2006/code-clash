import React, { useCallback, useEffect, useRef, useState } from 'react';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api, WS_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';

const MAX_FRIENDS = 3;

function formatMsgTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function FriendsPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState({
    friends: [],
    receivedRequests: [],
    sentRequests: [],
    allUsers: [],
  });
  const [activeTab, setActiveTab] = useState('squad');
  const [allUsersOpen, setAllUsersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [alertMsg, setAlertMsg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [busyKey, setBusyKey] = useState('');

  // 1-to-1 Friend Chat State
  const [activeChatFriend, setActiveChatFriend] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const messagesEndRef = useRef(null);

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

  useEffect(() => {
    loadOverview();
    const onUpdated = () => loadOverview();
    window.addEventListener('cc:friendsUpdated', onUpdated);
    return () => window.removeEventListener('cc:friendsUpdated', onUpdated);
  }, [loadOverview]);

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

  const handleAction = async (key, fn, successText) => {
    setBusyKey(key);
    try {
      await fn();
      if (successText) showMessage(successText, 'success');
      await loadOverview();
      window.dispatchEvent(new CustomEvent('cc:friendsUpdated'));
    } catch (err) {
      showMessage(err.message || 'Action failed', 'error');
    } finally {
      setBusyKey('');
    }
  };

  const filteredUsers = allUsers.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(u.displayName || '')
        .toLowerCase()
        .includes(q) || String(u.username || '').toLowerCase().includes(q)
    );
  });

  const getInitial = (u) => (u.displayName || u.username || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="cc-fr-page">
      <Navbar activePage="friends" />

      <main className="page-content cc-fr-main">
        <PageContainer>
          {/* Hero Header */}
          <header className="cc-fr-hero">
            <div>
              <div className="cc-fr-title-row">
                <span className="cc-fr-hero-icon" aria-hidden="true">
                  👥
                </span>
                <div>
                  <h1 className="cc-fr-title">
                    Squad &amp; <span>Friends</span>
                  </h1>
                  <p className="cc-fr-subtitle">Build your 2v2 coding squad (up to {MAX_FRIENDS} friends)</p>
                  <div className="cc-fr-accent-bar"></div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary cc-fr-add-btn"
              disabled={limitReached}
              onClick={() => setAllUsersOpen((o) => !o)}
            >
              {limitReached ? '🔒 Squad Full' : '👥 Add Friend'}
            </button>
          </header>

          {alertMsg && (
            <div className={`alert alert-${alertMsg.type}`} style={{ display: 'block', marginBottom: '1rem' }}>
              {alertMsg.text}
            </div>
          )}

          {/* 3 Summary Stat Cards */}
          <div className="cc-fr-stats-grid">
            <div className="cc-fr-stat-card cc-fr-stat-purple">
              <div className="cc-fr-stat-icon">👥</div>
              <div>
                <div className="cc-fr-stat-val">{friends.length}</div>
                <div className="cc-fr-stat-lbl">Squad Members</div>
              </div>
            </div>
            <div className="cc-fr-stat-card cc-fr-stat-orange">
              <div className="cc-fr-stat-icon">✉️</div>
              <div>
                <div className="cc-fr-stat-val">{received.length}</div>
                <div className="cc-fr-stat-lbl">Incoming</div>
              </div>
            </div>
            <div className="cc-fr-stat-card cc-fr-stat-green">
              <div className="cc-fr-stat-icon">✈️</div>
              <div>
                <div className="cc-fr-stat-val">{sent.length}</div>
                <div className="cc-fr-stat-lbl">Sent</div>
              </div>
            </div>
          </div>

          {/* Add Friend Search Panel */}
          {allUsersOpen && (
            <div className="cc-fr-panel mb-5">
              <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                <h3 className="text-lg font-bold text-white">Find Players</h3>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search players..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAllUsersOpen(false)}>
                    ✕
                  </button>
                </div>
              </div>

              {limitReached ? (
                <div className="empty-gaming">
                  <div className="empty-icon">🚫</div>
                  <div className="empty-text">Squad is full (3/3)</div>
                  <div className="empty-hint">You've reached the maximum number of friends</div>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="empty-gaming">
                  <div className="empty-icon">🔎</div>
                  <div className="empty-text">No players found</div>
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {filteredUsers.map((u) => (
                    <div key={u.userId} className="request-row">
                      <div className="gamer-avatar" style={{ width: '42px', height: '42px', fontSize: '1rem' }}>
                        {getInitial(u)}
                      </div>
                      <div className="req-info">
                        <div className="req-name">{u.displayName || u.username}</div>
                        <div className="req-meta">@{u.username}</div>
                      </div>
                      <div className="req-actions flex gap-2">
                        {u.relation === 'FRIEND' ? (
                          <button className="btn-gamer btn-gamer-friends" disabled>
                            ✓ Friends
                          </button>
                        ) : u.relation === 'SENT' ? (
                          u.requestId ? (
                            <button
                              className="btn-gamer btn-gamer-cancel"
                              disabled={busyKey === `cancel-${u.requestId}`}
                              onClick={() =>
                                handleAction(
                                  `cancel-${u.requestId}`,
                                  () => api.cancelFriendRequest(u.requestId),
                                  'Friend request cancelled'
                                )
                              }
                            >
                              ✕ Cancel
                            </button>
                          ) : (
                            <button className="btn-gamer btn-gamer-pending" disabled>
                              ⏳ Requested
                            </button>
                          )
                        ) : u.relation === 'RECEIVED' ? (
                          <>
                            <button
                              className="btn-gamer btn-gamer-accept"
                              disabled={busyKey === `accept-${u.requestId}`}
                              onClick={() =>
                                handleAction(
                                  `accept-${u.requestId}`,
                                  () => api.acceptFriendRequest(u.requestId),
                                  'Friend request accepted'
                                )
                              }
                            >
                              ✓ Accept
                            </button>
                            <button
                              className="btn-gamer btn-gamer-reject"
                              disabled={busyKey === `reject-${u.requestId}`}
                              onClick={() =>
                                handleAction(
                                  `reject-${u.requestId}`,
                                  () => api.rejectFriendRequest(u.requestId),
                                  'Friend request declined'
                                )
                              }
                            >
                              ✕ Decline
                            </button>
                          </>
                        ) : (
                          <button
                            className="btn-gamer btn-gamer-add"
                            disabled={busyKey === `add-${u.userId}`}
                            onClick={() =>
                              handleAction(
                                `add-${u.userId}`,
                                () => api.sendFriendRequest(u.userId),
                                'Friend request sent successfully'
                              )
                            }
                          >
                            {busyKey === `add-${u.userId}` ? 'Sending...' : '＋ Add'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Filter Tabs */}
          <div className="cc-fr-tabs">
            <button
              type="button"
              className={`cc-fr-tab ${activeTab === 'squad' ? 'active' : ''}`}
              onClick={() => setActiveTab('squad')}
            >
              👥 Squad ({friends.length})
            </button>
            <button
              type="button"
              className={`cc-fr-tab ${activeTab === 'received' ? 'active' : ''}`}
              onClick={() => setActiveTab('received')}
            >
              ✉️ Received ({received.length})
            </button>
            <button
              type="button"
              className={`cc-fr-tab ${activeTab === 'sent' ? 'active' : ''}`}
              onClick={() => setActiveTab('sent')}
            >
              ✈️ Sent ({sent.length})
            </button>
          </div>

          {/* Main Content + Optional Active Chat Split */}
          <div className={`cc-fr-workspace ${activeChatFriend ? 'has-chat' : ''}`}>
            <div className="cc-fr-panel">
              {loading ? (
                <div className="loading-spinner"></div>
              ) : errorMsg ? (
                <div className="empty-gaming">
                  <div className="empty-icon">⚠️</div>
                  <div className="empty-text">Could not load squad data</div>
                  <div className="empty-hint">{errorMsg}</div>
                </div>
              ) : activeTab === 'squad' ? (
                <>
                  <div className="cc-fr-panel-head">
                    <h2>👥 Your Squad</h2>
                    <span className="cc-fr-count-pill">
                      {friends.length} / {MAX_FRIENDS} Members
                    </span>
                  </div>

                  {friends.length === 0 ? (
                    <div className="empty-gaming">
                      <div className="empty-icon">🎮</div>
                      <div className="empty-text">No squad members yet</div>
                      <div className="empty-hint">Click "Add Friend" to recruit players to your crew</div>
                    </div>
                  ) : (
                    <div className="cc-fr-squad-list">
                      {friends.map((friend) => {
                        const isChatting = activeChatFriend?.userId === friend.userId;
                        return (
                          <div
                            key={friend.userId}
                            className={`cc-fr-member-row ${isChatting ? 'active-chat' : ''}`}
                          >
                            <div className="cc-fr-member-left">
                              <div className="cc-fr-avatar-wrap">
                                <span className="cc-fr-avatar">{getInitial(friend)}</span>
                                <span
                                  className={`cc-fr-status-dot ${friend.isOnline ? 'online' : 'offline'}`}
                                  title={friend.isOnline ? 'Online' : 'Offline'}
                                ></span>
                              </div>
                              <div className="cc-fr-member-info">
                                <div className="cc-fr-member-name">{friend.displayName || friend.username}</div>
                                <div className="cc-fr-member-handle">
                                  @{friend.username} •{' '}
                                  <span className={friend.isOnline ? 'text-green-400' : 'text-gray-500'}>
                                    {friend.isOnline ? 'Online' : 'Offline'}
                                  </span>
                                </div>
                              </div>
                              <span className="cc-fr-role-badge">👑 Squad Member</span>
                            </div>

                            <div className="cc-fr-member-actions">
                              <button
                                type="button"
                                className={`cc-fr-chat-btn ${isChatting ? 'active' : ''}`}
                                onClick={() => setActiveChatFriend(isChatting ? null : friend)}
                              >
                                💬 Chat
                              </button>
                              <button
                                type="button"
                                className="cc-fr-remove-btn"
                                disabled={busyKey === `remove-${friend.userId}`}
                                onClick={() =>
                                  handleAction(
                                    `remove-${friend.userId}`,
                                    () => api.removeFriend(friend.userId),
                                    'Removed from squad'
                                  )
                                }
                              >
                                ✕ Remove
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : activeTab === 'received' ? (
                received.length === 0 ? (
                  <div className="empty-gaming">
                    <div className="empty-icon">📭</div>
                    <div className="empty-text">No incoming requests</div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {received.map((req) => (
                      <div key={req.requestId} className="request-row">
                        <div className="gamer-avatar" style={{ width: '42px', height: '42px', fontSize: '1rem' }}>
                          {(req.fromDisplayName || req.fromUsername || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="req-info">
                          <div className="req-name">{req.fromDisplayName || req.fromUsername}</div>
                          <div className="req-meta">@{req.fromUsername}</div>
                        </div>
                        <div className="req-actions flex gap-2">
                          <button
                            type="button"
                            className="btn-gamer btn-gamer-accept"
                            disabled={limitReached || busyKey === `accept-${req.requestId}`}
                            onClick={() =>
                              handleAction(
                                `accept-${req.requestId}`,
                                () => api.acceptFriendRequest(req.requestId),
                                'Friend request accepted'
                              )
                            }
                          >
                            {limitReached ? 'Limit Reached' : '✓ Accept'}
                          </button>
                          <button
                            type="button"
                            className="btn-gamer btn-gamer-reject"
                            disabled={busyKey === `reject-${req.requestId}`}
                            onClick={() =>
                              handleAction(
                                `reject-${req.requestId}`,
                                () => api.rejectFriendRequest(req.requestId),
                                'Friend request declined'
                              )
                            }
                          >
                            ✕ Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : sent.length === 0 ? (
                <div className="empty-gaming">
                  <div className="empty-icon">🕐</div>
                  <div className="empty-text">No pending requests</div>
                </div>
              ) : (
                <div className="space-y-2">
                  {sent.map((req) => (
                    <div key={req.requestId} className="request-row">
                      <div className="gamer-avatar" style={{ width: '42px', height: '42px', fontSize: '1rem' }}>
                        {(req.toDisplayName || req.toUsername || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="req-info">
                        <div className="req-name">{req.toDisplayName || req.toUsername}</div>
                        <div className="req-meta">@{req.toUsername}</div>
                      </div>
                      <div className="req-actions flex gap-2">
                        <span className="btn-gamer btn-gamer-pending">⏳ Pending</span>
                        <button
                          type="button"
                          className="btn-gamer btn-gamer-cancel"
                          disabled={busyKey === `cancel-${req.requestId}`}
                          onClick={() =>
                            handleAction(
                              `cancel-${req.requestId}`,
                              () => api.cancelFriendRequest(req.requestId),
                              'Friend request cancelled'
                            )
                          }
                        >
                          ✕ Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 1-to-1 Friend Chat Panel */}
            {activeChatFriend && (
              <section className="cc-chat-panel" aria-label="Friend Chat">
                <header className="cc-chat-header">
                  <div className="cc-chat-peer">
                    <div className="cc-fr-avatar-wrap">
                      <span className="cc-fr-avatar cc-fr-avatar-sm">{getInitial(activeChatFriend)}</span>
                      <span
                        className={`cc-fr-status-dot ${activeChatFriend.isOnline ? 'online' : 'offline'}`}
                      ></span>
                    </div>
                    <div>
                      <div className="cc-chat-peer-name">
                        {activeChatFriend.displayName || activeChatFriend.username}
                      </div>
                      <div className="cc-chat-peer-status">
                        @{activeChatFriend.username} • {activeChatFriend.isOnline ? 'Online' : 'Offline'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setActiveChatFriend(null)}
                    aria-label="Close chat"
                  >
                    ✕
                  </button>
                </header>

                <div className="cc-chat-messages">
                  {chatLoading ? (
                    <div className="cc-chat-empty">Loading conversation...</div>
                  ) : chatError ? (
                    <div className="cc-chat-empty text-red-400">{chatError}</div>
                  ) : messages.length === 0 ? (
                    <div className="cc-chat-empty">No messages yet. Say hello to start the conversation!</div>
                  ) : (
                    messages.map((msg) => {
                      const isSent = msg.senderId === user?.userId || msg.senderUsername === user?.username;
                      return (
                        <div key={msg.id} className={`cc-chat-msg-wrap ${isSent ? 'sent' : 'received'}`}>
                          <div className={`cc-chat-bubble ${isSent ? 'sent' : 'received'}`}>
                            <div className="cc-chat-text">{msg.content}</div>
                            <div className="cc-chat-time">{formatMsgTime(msg.createdAt)}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <form className="cc-chat-input-bar" onSubmit={handleSendMessage}>
                  <input
                    type="text"
                    className="cc-chat-input"
                    placeholder={`Message ${activeChatFriend.displayName || activeChatFriend.username}...`}
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    maxLength={2000}
                    disabled={sendingMsg}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm cc-chat-send-btn"
                    disabled={sendingMsg || !messageInput.trim()}
                  >
                    {sendingMsg ? '...' : 'Send'}
                  </button>
                </form>
              </section>
            )}
          </div>
        </PageContainer>
      </main>
    </div>
  );
}
