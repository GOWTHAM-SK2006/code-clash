import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { useAuth } from '../context/AuthContext';

export default function AboutPage() {
  const { isLoggedIn } = useAuth();

  return (
    <div className="cc-about-page">
      <Navbar activePage="about" />

      <main className="page-content cc-about-main">
        <PageContainer>
          <header className="page-header mb-8">
            <h1 className="cc-ref-title">
              ⚡ About <span>CodeClash</span>
            </h1>
            <p className="cc-ref-subtitle">
              Real-time competitive coding duels, squad battles, tournaments, and global rankings.
            </p>
            <div className="cc-ref-accent-bar"></div>
          </header>

          {/* Platform Overview & CTAs */}
          <section className="cc-about-hero-card">
            <div className="cc-about-hero-copy">
              <h2>Compete. Learn. Conquer.</h2>
              <p>
                CodeClash turns algorithmic problem-solving into fast-paced esports. Challenge coders 1v1, team up in
                2v2 squad battles, bid coins in weekly tournaments, and climb the global leaderboard.
              </p>
            </div>
            <div className="cc-about-hero-actions">
              {isLoggedIn ? (
                <Link to="/dashboard" className="btn btn-primary">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-ghost">
                    Log In
                  </Link>
                  <Link to="/register" className="btn btn-primary">
                    Create Free Account
                  </Link>
                </>
              )}
            </div>
          </section>

          {/* Battle Modes Overview */}
          <section className="cc-about-section">
            <h2 className="cc-about-section-title">⚔️ Battle Modes</h2>
            <div className="cc-about-grid">
              <div className="cc-about-card">
                <div className="cc-about-card-icon">⚔️</div>
                <h3>1v1 Battle</h3>
                <p>Head-to-head real-time coding duel matched by difficulty (Easy, Medium, Hard). Fastest correct solution wins 2x reward.</p>
              </div>
              <div className="cc-about-card">
                <div className="cc-about-card-icon">👥</div>
                <h3>2v2 Team Battle</h3>
                <p>Recruit a squad friend and face another duo in real time. Coordinate, solve, and split the victory rewards.</p>
              </div>
              <div className="cc-about-card">
                <div className="cc-about-card-icon">🎯</div>
                <h3>
                  Custom Match <span className="cc-about-upcoming-pill">Upcoming</span>
                </h3>
                <p>Choose your preferred mode and difficulty, or practice problems at your own pace before entering ranked duels.</p>
              </div>
              <div className="cc-about-card">
                <div className="cc-about-card-icon">🐛</div>
                <h3>
                  Error Battle <span className="cc-about-upcoming-pill">Upcoming</span>
                </h3>
                <p>Find and fix broken code faster than your opponent under strict time and test-case validation.</p>
              </div>
            </div>
          </section>

          {/* How to Play / Rules */}
          <section className="cc-about-section">
            <h2 className="cc-about-section-title">📜 How to Play &amp; Arena Rules</h2>
            <div className="cc-about-rules-grid">
              <div className="cc-about-rule">
                <span className="cc-about-rule-num">01</span>
                <div>
                  <h4>Choose a Challenge</h4>
                  <p>Pick Easy (15 Coins), Medium (20 Coins), or Hard (30 Coins). Entry coins are staked when matchmaking begins.</p>
                </div>
              </div>
              <div className="cc-about-rule">
                <span className="cc-about-rule-num">02</span>
                <div>
                  <h4>Code in Sandboxed Execution</h4>
                  <p>Write and run your solution in a secure, isolated execution environment with fair CPU and memory limits.</p>
                </div>
              </div>
              <div className="cc-about-rule">
                <span className="cc-about-rule-num">03</span>
                <div>
                  <h4>Win Coins, XP &amp; Levels</h4>
                  <p>Winners earn 2x coin rewards and XP to level up. Losers receive no coin reward, keeping stakes competitive.</p>
                </div>
              </div>
              <div className="cc-about-rule">
                <span className="cc-about-rule-num">04</span>
                <div>
                  <h4>Explore Public Rankings</h4>
                  <p>Anyone can browse the Global Leaderboard, Events, and Battle Modes. Sign in anytime to enter the arena.</p>
                </div>
              </div>
            </div>
          </section>
        </PageContainer>
      </main>
    </div>
  );
}

