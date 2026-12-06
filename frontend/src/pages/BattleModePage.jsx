import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';

export default function BattleModePage() {
  return (
    <div>
      <Navbar activePage="battle" />

      <main className="page-content">
        <PageContainer>
          <div className="page-header battle-mode-header">
            <h1 className="cc-ref-title">
              ⚔️ Choose <span>Battle Mode</span>
            </h1>
            <p className="cc-ref-subtitle">Select your match type to continue</p>
            <div className="cc-ref-accent-bar"></div>
          </div>

          <div className="battle-mode-grid">
            <Link to="/battle" className="card card-glow battle-mode-card battle-mode-card-active">
              <span className="battle-mode-badge">Available</span>
              <h3>1 vs 1</h3>
              <p>Classic head-to-head coding duel with random opponent matching.</p>
              <span className="battle-mode-cta">Continue to 1v1 Arena →</span>
            </Link>

            <Link
              to="/battle?mode=2v2"
              className="card card-glow battle-mode-card battle-mode-card-active"
              id="mode2v2Btn"
            >
              <span className="battle-mode-badge" style={{ background: 'var(--glow-secondary)' }}>
                Team Collaboration
              </span>
              <h3>2 vs 2</h3>
              <p>Team up with a friend to outcode another duo in real-time!</p>
              <span className="battle-mode-cta">Choose Difficulty &amp; Invite →</span>
            </Link>
          </div>
        </PageContainer>
      </main>
    </div>
  );
}

