import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <NavLink to="/" className="nav-brand">🏏 CricketLive</NavLink>
          <div className="nav-links">
            <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Matches</NavLink>
            <NavLink to="/news" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>News</NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Admin</NavLink>
            )}
            {user ? (
              <div className="flex items-center gap-2" style={{ marginLeft: 8 }}>
                <span className={`nav-role-badge ${isAdmin ? 'btn-primary' : 'badge-upcoming'}`}
                  style={isAdmin ? { background: 'var(--accent-green)', color: '#0a0e1a' } : {}}>
                  {user.name}
                </span>
                <button className="btn btn-sm btn-secondary" onClick={handleLogout}>Logout</button>
              </div>
            ) : (
              <NavLink to="/login" className="btn btn-sm btn-primary" style={{ marginLeft: 8 }}>Login</NavLink>
            )}
          </div>
        </div>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  );
}
