import React, { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';

const MAX_FRIENDS = 3;

export default function FriendsPage() {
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

  const showMessage = (text, type = 'success') => {
    setAlertMsg({ text, type });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  const loadOverview = useCallback(async () => {
    try {
      const data = await api.getFriendsOverview();
      setOverview({
        friends: data.friends || [],
        receivedRequests: data.receivedRequests || [],
        sentRequests: data.sentRequests || [],
        allUsers: data.allUsers || [],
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
    <div>
      <Navbar activePage="friends" />

      <main className="page-content">
        <PageContainer>
          <div className="page-header flex items-center justify-between flex-wrap gap-4 mb-6">
            <div>
              <h1>👥 Squad &amp; Friends</h1>
              <p style={{ color: 'var(--text-secondary)' }}>Build your 2v2 coding squad (up to {MAX_FRIENDS} friends)</p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={limitReached}
              onClick={() => setAllUsersOpen((o) => !o)}
            >
              {limitReached ? '🔒 Squad Full' : '＋ Add Friend'}
            </button>
          </div>

          {alertMsg && (
            <div className={`alert alert-${alertMsg.type}`} style={{ display: 'block', marginBottom: '1rem' }}>
              {alertMsg.text}
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="card p-4 text-center">
              <div className="text-2xl font-black text-white">{friends.length}</div>
              <div className="text-xs text-gray-400 uppercase">Squad Members</div>
            </div>
            <div className="card p-4 text-center">
              <div className="text-2xl font-black text-[#FF6B00]">{received.length}</div>
              <div className="text-xs text-gray-400 uppercase">Incoming</div>
            </div>
            <div className="card p-4 text-center">
              <div className="text-2xl font-black text-white">{sent.length}</div>
              <div className="text-xs text-gray-400 uppercase">Sent</div>
            </div>
          </div>

          {allUsersOpen && (
            <div className="card p-5 mb-6">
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

          <div className="flex gap-2 mb-4">
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'squad' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('squad')}
            >
              Squad ({friends.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'received' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('received')}
            >
              Received ({received.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'sent' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('sent')}
            >
              Sent ({sent.length})
            </button>
          </div>

          {loading ? (
            <div className="loading-spinner"></div>
          ) : errorMsg ? (
            <div className="empty-gaming">
              <div className="empty-icon">⚠️</div>
              <div className="empty-text">Could not load squad data</div>
              <div className="empty-hint">{errorMsg}</div>
            </div>
          ) : activeTab === 'squad' ? (
            friends.length === 0 ? (
              <div className="empty-gaming">
                <div className="empty-icon">🎮</div>
                <div className="empty-text">No squad members yet</div>
                <div className="empty-hint">Click "Add Friend" to recruit players to your crew</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {friends.map((friend) => (
                  <div key={friend.userId} className="gamer-card">
                    <div className="gamer-card-inner">
                      <div className="gamer-avatar">{getInitial(friend)}</div>
                      <div className="gamer-info">
                        <div className="gamer-name">{friend.displayName || friend.username}</div>
                        <div className="gamer-handle">@{friend.username}</div>
                        <div className="gamer-tag">⚔️ Squad Member</div>
                      </div>
                      <button
                        type="button"
                        className="btn-gamer btn-gamer-remove"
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
                ))}
              </div>
            )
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
        </PageContainer>
      </main>
    </div>
  );
}

