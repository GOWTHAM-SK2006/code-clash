import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import { api, setOnUnauthorized, WS_BASE } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => api.getUser());
  const [isLoggedIn, setIsLoggedIn] = useState(() => api.isLoggedIn());
  const [platformSettings, setPlatformSettings] = useState(null);
  const [battleInvite, setBattleInvite] = useState(null);
  const [systemHud, setSystemHud] = useState(null);
  const [searchingHud, setSearchingHud] = useState({ visible: false, difficulty: '' });
  const stompRef = useRef(null);

  const showSystemHUD = useCallback((message, type = 'success') => {
    setSystemHud({ message, type, id: Date.now() });
    setTimeout(() => {
      setSystemHud((prev) => (prev && Date.now() - prev.id >= 4900 ? null : prev));
    }, 5000);
  }, []);

  const showSearchingHUD = useCallback((difficulty = '') => {
    setSearchingHud({ visible: true, difficulty });
  }, []);

  const hideSearchingHUD = useCallback(() => {
    setSearchingHud({ visible: false, difficulty: '' });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('cc_token');
    localStorage.removeItem('cc_user');
    setUser(null);
    setIsLoggedIn(false);
    if (stompRef.current) {
      try {
        stompRef.current.deactivate();
      } catch {}
      stompRef.current = null;
    }
    navigate('/login');
  }, [navigate]);

  useEffect(() => {
    setOnUnauthorized(() => logout);
  }, [logout]);

  const login = useCallback((authResponse) => {
    api.setAuth(authResponse);
    setUser(api.getUser());
    setIsLoggedIn(true);
  }, []);

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      const next = { ...(prev || {}), ...partial };
      localStorage.setItem('cc_user', JSON.stringify(next));
      return next;
    });
  }, []);

  // Fetch platform settings once
  useEffect(() => {
    let mounted = true;
    api
      .getSettings()
      .then((settings) => {
        if (mounted) setPlatformSettings(settings);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Global STOMP WebSocket for battle invites & matchmaking notifications
  useEffect(() => {
    if (!isLoggedIn || !user?.username) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_BASE),
      reconnectDelay: 5000,
      debug: () => {},
      onConnect: () => {
        client.subscribe(`/topic/notifications/${user.username}`, (message) => {
          try {
            const data = JSON.parse(message.body);
            if (data.type === 'MATCHMAKING_EVENT') {
              window.dispatchEvent(new CustomEvent('cc:matchmakingEvent', { detail: data }));
              const onBattlePage = window.location.pathname.toLowerCase().startsWith('/battle');
              if (
                !onBattlePage &&
                (data.event === 'HUMAN_MATCH_CREATED' ||
                  data.event === 'AI_MATCH_CREATED' ||
                  data.event === 'MATCH_CREATED') &&
                data.battleId
              ) {
                navigate(`/battle-room?battleId=${data.battleId}`);
              }
            } else if (data.type === 'BATTLE_INVITE') {
              setBattleInvite(data);
              setTimeout(() => {
                setBattleInvite((prev) => (prev?.inviteId === data.inviteId ? null : prev));
              }, 30000);
            } else if (data.type === 'BATTLE_TEAM_READY') {
              showSearchingHUD(data.difficulty || '');
            } else if (data.type === 'BATTLE_MATCHED' || data.type === 'BATTLE_INVITE_ACCEPTED') {
              hideSearchingHUD();
              navigate(`/battle-room?battleId=${data.battleId}`);
            } else if (data.type === 'BATTLE_CANCELLED') {
              hideSearchingHUD();
              showSystemHUD(data.message || 'Recruitment aborted by teammate.', 'error');
            }
          } catch {}
        });
      },
    });

    client.activate();
    stompRef.current = client;

    return () => {
      try {
        client.deactivate();
      } catch {}
      stompRef.current = null;
    };
  }, [isLoggedIn, user?.username, navigate, showSearchingHUD, hideSearchingHUD, showSystemHUD]);

  // Determine if current page is disabled by admin settings
  const path = location.pathname.toLowerCase();
  const pageMap = {
    '/dashboard': 'dashboard',
    '/dashboard.html': 'dashboard',
    '/battle-mode': 'battle',
    '/battle-mode.html': 'battle',
    '/events': 'events',
    '/events.html': 'events',
    '/leaderboard': 'leaderboard',
    '/leaderboard.html': 'leaderboard',
    '/friends': 'friends',
    '/friends.html': 'friends',
  };
  const currentPageKey = pageMap[path] || null;
  const disabledPageName =
    currentPageKey && platformSettings?.pages?.[currentPageKey] === false ? currentPageKey : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn,
        platformSettings,
        disabledPageName,
        battleInvite,
        setBattleInvite,
        systemHud,
        searchingHud,
        showSystemHUD,
        showSearchingHUD,
        hideSearchingHUD,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

