import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { role, logout, isAdmin } = useAuth();
  const location = useLocation();
  const active = (path) => location.pathname.startsWith(path) ? 'nav-link active' : 'nav-link';

  return (
    <nav className="navbar">
      <div className="navbar-brand">🏏 CRICKET<span>LIVE</span></div>
      <div className="nav-links">
        <Link className={active('/matches')} to="/matches">Matches</Link>
        <Link className={active('/news')} to="/news">News</Link>
        {isAdmin && <>
          <Link className={active('/admin/players')} to="/admin/players">Players</Link>
          <Link className={active('/admin/matches')} to="/admin/matches">Manage</Link>
        </>}
        <span className={`role-badge ${role}`}>{role}</span>
        <button className="btn btn-ghost btn-sm" onClick={logout}>Logout</button>
      </div>
    </nav>
  );
}
