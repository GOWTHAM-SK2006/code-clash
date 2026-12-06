import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import GlobalOverlays from './components/GlobalOverlays';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import BattleModePage from './pages/BattleModePage';
import BattlePage from './pages/BattlePage';
import BattleRoomPage from './pages/BattleRoomPage';
import EventsPage from './pages/EventsPage';
import BiddingPage from './pages/BiddingPage';
import ContestPage from './pages/ContestPage';
import ContestProblemPage from './pages/ContestProblemPage';
import LeaderboardPage from './pages/LeaderboardPage';
import FriendsPage from './pages/FriendsPage';
import LearnPage from './pages/LearnPage';
import ProblemsPage from './pages/ProblemsPage';
import ProblemPage from './pages/ProblemPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import MaintenancePage from './pages/MaintenancePage';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
        <GlobalOverlays />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/index.html" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login.html" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register.html" element={<RegisterPage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />
          <Route path="/maintenance.html" element={<MaintenancePage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard.html"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile.html"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/battle-mode"
            element={
              <ProtectedRoute>
                <BattleModePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/battle-mode.html"
            element={
              <ProtectedRoute>
                <BattleModePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/battle"
            element={
              <ProtectedRoute>
                <BattlePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/battle.html"
            element={
              <ProtectedRoute>
                <BattlePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/battle-room"
            element={
              <ProtectedRoute>
                <BattleRoomPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/battle-room.html"
            element={
              <ProtectedRoute>
                <BattleRoomPage />
              </ProtectedRoute>
            }
          />

          <Route path="/events" element={<EventsPage />} />
          <Route path="/events.html" element={<EventsPage />} />

          <Route
            path="/bidding"
            element={
              <ProtectedRoute>
                <BiddingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bidding.html"
            element={
              <ProtectedRoute>
                <BiddingPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/contest"
            element={
              <ProtectedRoute>
                <ContestPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contest.html"
            element={
              <ProtectedRoute>
                <ContestPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/contest-problem"
            element={
              <ProtectedRoute>
                <ContestProblemPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contest-problem.html"
            element={
              <ProtectedRoute>
                <ContestProblemPage />
              </ProtectedRoute>
            }
          />

          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/leaderboard.html" element={<LeaderboardPage />} />

          <Route
            path="/friends"
            element={
              <ProtectedRoute>
                <FriendsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/friends.html"
            element={
              <ProtectedRoute>
                <FriendsPage />
              </ProtectedRoute>
            }
          />

          <Route path="/learn" element={<LearnPage />} />
          <Route path="/learn.html" element={<LearnPage />} />

          <Route path="/problems" element={<ProblemsPage />} />
          <Route path="/problems.html" element={<ProblemsPage />} />

          <Route path="/problem" element={<ProblemPage />} />
          <Route path="/problem.html" element={<ProblemPage />} />

          <Route path="/admin-dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin-dashboard.html" element={<AdminDashboardPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
    </ThemeProvider>
  );
}

