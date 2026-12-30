export const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
export const WS_BASE = import.meta.env.VITE_WS_URL || '/ws-codeclash';

let onUnauthorizedCallback = null;
const responseCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

export function setOnUnauthorized(cb) {
  onUnauthorizedCallback = cb;
}

export const api = {
  getToken() {
    return localStorage.getItem('cc_token');
  },

  setAuth(data) {
    responseCache.clear();
    localStorage.setItem('cc_token', data.token);
    localStorage.setItem(
      'cc_user',
      JSON.stringify({
        username: data.username,
        displayName: data.displayName,
        userId: data.userId,
        avatarUrl: data.avatarUrl || null,
      })
    );
  },

  getUser() {
    const u = localStorage.getItem('cc_user');
    try {
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },

  logout() {
    responseCache.clear();
    localStorage.removeItem('cc_token');
    localStorage.removeItem('cc_user');
    if (onUnauthorizedCallback) {
      onUnauthorizedCallback();
    } else {
      window.location.href = '/login';
    }
  },

  clearCache() {
    responseCache.clear();
  },

  peekCache(endpoint) {
    const token = this.getToken() || 'anon';
    const entry = responseCache.get(`${token}:${endpoint}`);
    if (!entry) return null;
    if (Date.now() - entry.ts > CACHE_TTL_MS) {
      responseCache.delete(`${token}:${endpoint}`);
      return null;
    }
    return entry.data;
  },

  isLoggedIn() {
    const token = this.getToken();
    return Boolean(token && token.split('.').length === 3);
  },

  async request(endpoint, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();
    if (method !== 'GET') {
      responseCache.clear();
    }

    const url = `${API_BASE}${endpoint}`;
    const headers = { ...(options.headers || {}) };
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.getToken();
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(url, { cache: 'no-store', ...options, headers });
    const contentType = res.headers.get('content-type');

    if ((res.status === 401 || res.status === 403) && !options.skipAuthRedirect) {
      this.logout();
      throw new Error('Session expired. Please log in again.');
    }

    if (contentType && contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      if (method === 'GET') {
        responseCache.set(`${token || 'anon'}:${endpoint}`, { data, ts: Date.now() });
      }
      return data;
    } else {
      const text = await res.text();
      if (!res.ok) {
        throw new Error(text || res.statusText || `Request failed (${res.status})`);
      }
      return text;
    }
  },

  // Auth
  login(username, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
      skipAuthRedirect: true,
    });
  },

  register(username, email, password, displayName, mobileNumber) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, displayName, mobileNumber }),
      skipAuthRedirect: true,
    });
  },

  // Users
  getProfile() {
    return this.request('/users/me');
  },
  async updateProfile(payload) {
    const res = await this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res && res.token) {
      localStorage.setItem('cc_token', res.token);
    }
    return res;
  },
  getDashboard() {
    return this.request('/users/dashboard');
  },
  changePassword(currentPassword, newPassword) {
    return this.request('/users/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
  checkIn() {
    return this.request('/users/check-in', {
      method: 'POST',
    });
  },

  // Friends
  getFriendsOverview() {
    return this.request('/friends/overview');
  },
  sendFriendRequest(targetUserId) {
    return this.request(`/friends/requests/${targetUserId}`, {
      method: 'POST',
    });
  },
  acceptFriendRequest(requestId) {
    return this.request(`/friends/requests/${requestId}/accept`, {
      method: 'POST',
    });
  },
  rejectFriendRequest(requestId) {
    return this.request(`/friends/requests/${requestId}/reject`, {
      method: 'POST',
    });
  },
  cancelFriendRequest(requestId) {
    return this.request(`/friends/requests/${requestId}/cancel`, {
      method: 'POST',
    });
  },
  removeFriend(targetUserId) {
    return this.request(`/friends/${targetUserId}`, {
      method: 'DELETE',
    });
  },
  getFriendNotifications() {
    return this.request('/friends/notifications');
  },

  // Messages
  getConversations() {
    return this.request('/messages/conversations');
  },
  getConversation(friendId) {
    return this.request(`/messages/${friendId}`);
  },
  sendMessage(friendId, content) {
    return this.request(`/messages/${friendId}`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },
  markMessagesRead(friendId) {
    return this.request(`/messages/${friendId}/read`, {
      method: 'POST',
    });
  },

  // Problems
  getProblems(difficulty) {
    const q = difficulty ? `?difficulty=${difficulty}` : '';
    return this.request(`/problems${q}`);
  },
  getProblem(id) {
    return this.request(`/problems/${id}`);
  },

  // Submissions
  submitCode(problemId, code, language) {
    return this.request('/submissions', {
      method: 'POST',
      body: JSON.stringify({ problemId, code, language }),
    });
  },
  getSubmissions() {
    return this.request('/submissions');
  },

  // Battles
  createBattle(problemId) {
    return this.request('/battles/create', {
      method: 'POST',
      body: JSON.stringify({ problemId }),
    });
  },
  submitBattle(id, code, language) {
    return this.request(`/battles/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ code, language }),
    });
  },
  runBattle(id, code, language, inputData) {
    return this.request(`/battles/${id}/run`, {
      method: 'POST',
      body: JSON.stringify({ code, language, inputData }),
    });
  },
  cancelBattle(id) {
    return this.request(`/battles/${id}/cancel`, {
      method: 'POST',
    });
  },
  sendBattleEmoji(id, emoji) {
    return this.request(`/battles/${id}/emoji`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  },
  timeoutBattle(id) {
    return this.request(`/battles/${id}/timeout`, {
      method: 'POST',
    });
  },
  getBattle(id) {
    return this.request(`/battles/${id}`);
  },
  findBattle(difficulty, mode) {
    return this.request('/battles/find', {
      method: 'POST',
      body: JSON.stringify(mode ? { difficulty, mode } : { difficulty }),
    });
  },
  getMatchmakingStatus() {
    return this.request('/battles/matchmaking/status');
  },
  checkMyActiveBattle() {
    return this.request('/battles/my-active');
  },
  cancelFindBattle() {
    return this.request('/battles/cancel-find', { method: 'POST' });
  },
  inviteTeamBattle(friendId, difficulty) {
    return this.request('/battles/invite-team', {
      method: 'POST',
      body: JSON.stringify({ friendId, difficulty }),
    });
  },
  acceptBattleInvite(inviteId) {
    return this.request(`/battles/invites/${inviteId}/accept`, {
      method: 'POST',
    });
  },

  // Coins
  getCoinBalance() {
    return this.request('/coins/balance');
  },
  getCoinHistory() {
    return this.request('/coins/history');
  },

  // Leaderboard
  getLeaderboard() {
    return this.request('/leaderboard');
  },

  // Learning
  getLanguages() {
    return this.request('/languages');
  },
  getTopics(languageId) {
    return this.request(`/topics?languageId=${languageId}`);
  },
  getLessons(topicId) {
    return this.request(`/lessons?topicId=${topicId}`);
  },
  getLesson(id) {
    return this.request(`/lessons/${id}`);
  },

  // Notifications & Settings
  getNotifications() {
    return this.request('/notifications');
  },
  getNotificationCount() {
    return this.request('/notifications/unread-count');
  },
  markNotificationsRead() {
    return this.request('/notifications/mark-read', { method: 'POST' });
  },
  getSettings() {
    return this.request('/admin/public-settings', { skipAuthRedirect: true });
  },

  // Helpers
  getDepartment(username) {
    if (!username) return null;
    const match = username.match(/^[a-z]{3}\d{2}([a-z]{2})/i);
    if (!match) return null;
    const deptCode = match[1].toUpperCase();
    const depts = {
      AM: 'CSE (AIML)',
      CS: 'CSE',
      AD: 'AI & DS',
      IT: 'IT',
      EC: 'ECE',
      EE: 'EEE',
      ME: 'MECH',
      CE: 'CIVIL',
      CB: 'CSBS',
    };
    return depts[deptCode] || deptCode;
  },

  getStudentYear(username) {
    if (!username) return null;
    const match = username.match(/^[a-z]{3}(\d{2})/i);
    if (!match) return null;
    const yearCode = parseInt(match[1], 10);
    if (yearCode === 22) return '4th Year';
    if (yearCode === 23) return '3rd Year';
    if (yearCode === 24) return '2nd Year';
    if (yearCode === 25) return '1st Year';
    return null;
  },
};

