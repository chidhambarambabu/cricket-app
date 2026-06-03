import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Matches from './pages/Matches';
import MatchDetail from './pages/MatchDetail';
import AdminPlayers from './pages/AdminPlayers';
import AdminMatches from './pages/AdminMatches';
import AdminScore from './pages/AdminScore';
import News from './pages/News';
import './index.css';

function ProtectedRoute({ children, adminOnly }) {
  const { role } = useAuth();
  if (!role) return <Navigate to="/login" />;
  if (adminOnly && role !== 'admin') return <Navigate to="/matches" />;
  return children;
}

function AppRoutes() {
  const { role } = useAuth();
  return (
    <>
      {role && <Navbar />}
      <Routes>
        <Route path="/login" element={role ? <Navigate to="/matches" /> : <Login />} />
        <Route path="/" element={<Navigate to="/matches" />} />

        <Route path="/matches" element={<ProtectedRoute><Matches /></ProtectedRoute>} />
        <Route path="/matches/:id" element={<ProtectedRoute><MatchDetail /></ProtectedRoute>} />
        <Route path="/news" element={<ProtectedRoute><News /></ProtectedRoute>} />

        <Route path="/admin/players" element={<ProtectedRoute adminOnly><AdminPlayers /></ProtectedRoute>} />
        <Route path="/admin/matches" element={<ProtectedRoute adminOnly><AdminMatches /></ProtectedRoute>} />
        <Route path="/admin/score/:id" element={<ProtectedRoute adminOnly><AdminScore /></ProtectedRoute>} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
