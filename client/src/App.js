import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import MatchDetailPage from './pages/MatchDetailPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPlayers from './pages/admin/AdminPlayers';
import AdminMatches from './pages/admin/AdminMatches';
import AdminMatchSetup from './pages/admin/AdminMatchSetup';
import AdminScoring from './pages/admin/AdminScoring';
import AdminNews from './pages/admin/AdminNews';
import NewsPage from './pages/NewsPage';

const ProtectedAdmin = ({ children }) => {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/login" replace />;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route element={<Layout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/match/:id" element={<MatchDetailPage />} />
      <Route path="/news" element={<NewsPage />} />
      <Route path="/admin" element={<ProtectedAdmin><AdminDashboard /></ProtectedAdmin>} />
      <Route path="/admin/players" element={<ProtectedAdmin><AdminPlayers /></ProtectedAdmin>} />
      <Route path="/admin/matches" element={<ProtectedAdmin><AdminMatches /></ProtectedAdmin>} />
      <Route path="/admin/matches/:id/setup" element={<ProtectedAdmin><AdminMatchSetup /></ProtectedAdmin>} />
      <Route path="/admin/matches/:id/scoring" element={<ProtectedAdmin><AdminScoring /></ProtectedAdmin>} />
      <Route path="/admin/news" element={<ProtectedAdmin><AdminNews /></ProtectedAdmin>} />
    </Route>
  </Routes>
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-right" toastOptions={{ style: { background: '#1a1a2e', color: '#fff', border: '1px solid #00d4aa' } }} />
      </BrowserRouter>
    </AuthProvider>
  );
}
