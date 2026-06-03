import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { matchesAPI, playersAPI } from '../../utils/api';

export default function AdminDashboard() {
  const [matches, setMatches] = useState([]);
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    matchesAPI.getAll().then(r => setMatches(r.data)).catch(() => {});
    playersAPI.getAll().then(r => setPlayers(r.data)).catch(() => {});
  }, []);

  const live = matches.filter(m => m.status === 'live');
  const upcoming = matches.filter(m => m.status === 'upcoming');

  const cards = [
    { label: 'Total Matches', value: matches.length, icon: '🏏', color: 'var(--accent-green)', link: '/admin/matches' },
    { label: 'Live Now', value: live.length, icon: '🔴', color: 'var(--accent-red)', link: '/admin/matches' },
    { label: 'Upcoming', value: upcoming.length, icon: '📅', color: '#7986ff', link: '/admin/matches' },
    { label: 'Players', value: players.length, icon: '👤', color: 'var(--accent-yellow)', link: '/admin/players' },
  ];

  return (
    <div className="container page">
      <div className="section-header mb-6">
        <h2 className="section-title">Admin Dashboard</h2>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))' }}>
        {cards.map(c => (
          <Link to={c.link} key={c.label} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ cursor: 'pointer', transition: 'all 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.currentTarget.style.transform = ''}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{c.icon}</div>
              <div className="display-font" style={{ fontSize: 40, color: c.color }}>{c.value}</div>
              <div style={{ fontFamily: 'Rajdhani', fontSize: 13, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>{c.label}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid-2 mt-4">
        <div>
          <div className="section-header"><h3 className="section-title">Quick Actions</h3></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link to="/admin/matches" className="btn btn-primary">+ Create New Match</Link>
            <Link to="/admin/players" className="btn btn-secondary">+ Add Player</Link>
            <Link to="/admin/news" className="btn btn-secondary">+ Post News</Link>
          </div>
        </div>
        <div>
          <div className="section-header"><h3 className="section-title">Live Matches</h3></div>
          {live.length === 0 ? (
            <p className="text-muted text-sm">No live matches</p>
          ) : live.map(m => (
            <div key={m.id} className="card mb-2" style={{ padding: '12px 16px' }}>
              <div className="flex items-center justify-between">
                <span style={{ fontFamily: 'Rajdhani', fontWeight: 700 }}>{m.title}</span>
                <Link to={`/admin/matches/${m.id}/scoring`} className="btn btn-sm btn-primary">Score</Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
