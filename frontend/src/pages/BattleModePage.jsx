import React from 'react';
import { Link } from 'react-router-dom';
import { Swords, ArrowRight, Users } from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';

const BATTLE_MODES = [
  {
    type: '1 vs 1',
    badge: 'Available',
    description: 'Classic head-to-head coding duel with random opponent matching.',
    action: 'Continue to 1v1 Arena',
    image: '/images/1v1-battle.png',
    variant: 'one-v-one',
    to: '/battle',
  },
  {
    type: '2 vs 2',
    badge: 'Team Collaboration',
    description: 'Team up with a friend to outcode another duo in real-time!',
    action: 'Choose Difficulty & Invite',
    image: '/images/2v2-team.png',
    variant: 'two-v-two',
    to: '/battle?mode=2v2',
    id: 'mode2v2Btn',
  },
];

export default function BattleModePage() {
  return (
    <div className="cc-bm-page">
      <Navbar activePage="battle" />

      <main className="page-content cc-bm-main">
        <PageContainer className="cc-bm-container">
          <section className="cc-bm-heading">
            <div className="cc-bm-title-row">
              <Swords size={42} className="cc-bm-title-icon" aria-hidden="true" />
              <h1 className="cc-bm-title">
                Choose <span>Battle Mode</span>
              </h1>
            </div>
            <p className="cc-bm-subtitle">Select your match type to continue</p>
            <div className="cc-bm-accent-line" />
          </section>

          <section className="cc-bm-options" aria-label="Battle modes">
            {BATTLE_MODES.map((mode) => (
              <Link
                key={mode.type}
                to={mode.to}
                id={mode.id}
                className={`cc-bm-card ${mode.variant}`}
              >
                <div className="cc-bm-card-content">
                  <span className="cc-bm-badge">
                    {mode.variant === 'one-v-one' ? (
                      <>
                        <span className="cc-bm-available-dot" />
                        {mode.badge}
                      </>
                    ) : (
                      <>
                        <Users size={16} />
                        {mode.badge}
                      </>
                    )}
                  </span>

                  <h2>{mode.type}</h2>
                  <p>{mode.description}</p>

                  <span className="cc-bm-card-action">
                    {mode.action} <ArrowRight size={20} />
                  </span>
                </div>

                <div className="cc-bm-card-art">
                  <img src={mode.image} alt={`${mode.type} coding battle illustration`} />
                </div>
              </Link>
            ))}
          </section>
        </PageContainer>
      </main>
    </div>
  );
}
