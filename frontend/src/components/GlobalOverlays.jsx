import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export function promptLoginRequired() {
  window.dispatchEvent(new CustomEvent('cc:loginRequired'));
}

export default function GlobalOverlays() {
  const {
    disabledPageName,
    battleInvite,
    setBattleInvite,
    systemHud,
    searchingHud,
    showSearchingHUD,
    hideSearchingHUD,
    showSystemHUD,
  } = useAuth();
  const navigate = useNavigate();
  const [accepting, setAccepting] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  useEffect(() => {
    const onLoginRequired = () => setLoginModalOpen(true);
    const onEscape = (e) => {
      if (e.key === 'Escape') setLoginModalOpen(false);
    };
    window.addEventListener('cc:loginRequired', onLoginRequired);
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('cc:loginRequired', onLoginRequired);
      window.removeEventListener('keydown', onEscape);
    };
  }, []);

  const handleAcceptInvite = async () => {
    if (!battleInvite) return;
    setAccepting(true);
    try {
      const res = await api.acceptBattleInvite(battleInvite.inviteId);
      setBattleInvite(null);
      if (res.status === 'matched') {
        navigate(`/battle-room?battleId=${res.battleId}`);
      } else if (res.status === 'waiting_for_opponents') {
        showSearchingHUD();
      }
    } catch (e) {
      showSystemHUD(e.message, 'error');
      setBattleInvite(null);
    } finally {
      setAccepting(false);
    }
  };

  const handleAbortSearch = async () => {
    try {
      await api.cancelFindBattle();
    } catch {}
    hideSearchingHUD();
    window.location.reload();
  };

  return (
    <>
      {disabledPageName && (
        <div id="page-disabled-overlay">
          <div className="disabled-content">
            <div className="disabled-icon">🚧</div>
            <h1>Section Temporarily Offline</h1>
            <p>
              The <b>{disabledPageName.charAt(0).toUpperCase() + disabledPageName.slice(1)}</b> section is currently
              disabled by administrators for maintenance.
            </p>
            <Link to="/" className="btn btn-primary">
              Return to Home
            </Link>
          </div>
        </div>
      )}

      {battleInvite && (
        <div className="hud-toast">
          <div className="hud-header">
            <div className="hud-icon-box">⚔️</div>
            <div className="hud-details">
              <span className="hud-title">Combat Mission</span>
              <span className="hud-msg">
                <b>{battleInvite.fromDisplayName}</b> is requesting back-up in a 2v2 Battle!
              </span>
            </div>
          </div>
          <div className="hud-actions">
            <button className="hud-btn hud-btn-reject" title="Decline Mission" onClick={() => setBattleInvite(null)}>
              ✖
            </button>
            <button className="hud-btn hud-btn-accept" title="Accept Mission" disabled={accepting} onClick={handleAcceptInvite}>
              {accepting ? '...' : '✔'}
            </button>
          </div>
        </div>
      )}

      {systemHud && (
        <div
          className="hud-toast system-hud"
          style={{ borderColor: systemHud.type === 'error' ? '#FF3D00' : 'var(--accent)' }}
        >
          <div className="hud-header">
            <div
              className="hud-icon-box"
              style={{ borderColor: systemHud.type === 'error' ? '#FF3D00' : 'var(--accent)' }}
            >
              {systemHud.type === 'error' ? '⚠️' : '✅'}
            </div>
            <div className="hud-details">
              <span className="hud-title">{systemHud.type === 'error' ? 'System Error' : 'System Message'}</span>
              <span className="hud-msg">{systemHud.message}</span>
            </div>
          </div>
        </div>
      )}

      {searchingHud.visible && (
        <div className="hud-searching-overlay">
          <div className="hud-searching-card">
            <div className="radar-container">
              <div className="radar-circle"></div>
              <div className="radar-circle-inner"></div>
              <div className="radar-sweep"></div>
              <div className="ping-wave"></div>
            </div>
            <div className="hud-searching-status">Team Synchronized</div>
            <div className="hud-searching-msg">
              Searching for Opponent Duo {searchingHud.difficulty ? `[${searchingHud.difficulty}]` : ''}...
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: '1.5rem', fontSize: '0.8rem' }}>
              The battle will begin automatically once opponents are matched.
            </p>
            <button className="btn btn-ghost btn-sm" onClick={handleAbortSearch} style={{ marginTop: '2rem' }}>
              Abort Search
            </button>
          </div>
        </div>
      )}

      {loginModalOpen && (
        <div className="cc-auth-modal-backdrop" onClick={() => setLoginModalOpen(false)} role="dialog" aria-modal="true" aria-labelledby="ccLoginReqTitle">
          <div className="cc-auth-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="cc-auth-modal-close"
              aria-label="Close"
              onClick={() => setLoginModalOpen(false)}
            >
              ✕
            </button>
            <div className="cc-auth-modal-icon" aria-hidden="true">🔒</div>
            <h2 id="ccLoginReqTitle" className="cc-auth-modal-title">Login Required</h2>
            <p className="cc-auth-modal-desc">Please log in or create an account to access this feature.</p>
            <div className="cc-auth-modal-actions">
              <Link to="/login" className="cc-auth-btn-login" onClick={() => setLoginModalOpen(false)}>
                Log In
              </Link>
              <Link to="/register" className="cc-auth-btn-signup" onClick={() => setLoginModalOpen(false)}>
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

