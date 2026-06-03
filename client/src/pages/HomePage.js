import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { matchesAPI } from '../utils/api';

const MatchCard = ({ match }) => {
  const statusBadge = { live: 'badge-live', upcoming: 'badge-upcoming', completed: 'badge-completed' };
  const d = new Date(match.match_date);
  const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const timeStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  return (
    <Link to={`/match/${match.id}`} style={{ textDecoration: 'none' }}>
      <div className="card card-accent" style={{ cursor: 'pointer', transition: 'all 0.2s' }}
        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
        <div className="flex items-center justify-between mb-4">
          <span className={`badge ${statusBadge[match.status] || 'badge-upcoming'}`}>
            {match.status === 'live' && <span className="live-dot" style={{ display: 'inline-block', marginRight: 6 }}></span>}
            {match.status}
          </span>
          <span className="text-xs text-muted">{match.total_overs} Overs</span>
        </div>

        <h3 style={{ fontSize: 20, marginBottom: 8, color: 'var(--text-primary)' }}>
          {match.title || 'Upcoming Match'}
        </h3>

        {match.toss_winner && (
          <p className="text-sm text-muted" style={{ marginBottom: 8 }}>
            🪙 {match.toss_winner} won toss — elected to {match.toss_decision} first
          </p>
        )}

        <div className="flex items-center gap-3 text-xs text-muted" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <span>📍 {match.location || '—'}</span>
          <span>🏟️ {match.ground || '—'}</span>
          <span style={{ marginLeft: 'auto' }}>📅 {dateStr} {timeStr}</span>
        </div>

        {match.result && (
          <p className="text-sm text-green" style={{ marginTop: 10, fontWeight: 600 }}>🏆 {match.result}</p>
        )}
      </div>
    </Link>
  );
};

export default function HomePage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    matchesAPI.getAll().then(r => setMatches(r.data)).catch(console.error).finally(() => setLoading(false));
    const interval = setInterval(() => {
      matchesAPI.getAll().then(r => setMatches(r.data)).catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const filtered = filter === 'all' ? matches : matches.filter(m => m.status === filter);
  const live = matches.filter(m => m.status === 'live');

  return (
    <div className="container page">
      {live.length > 0 && (
        <div style={{ background: 'linear-gradient(135deg, rgba(255,71,87,0.1), rgba(255,71,87,0.03))', border: '1px solid rgba(255,71,87,0.2)', borderRadius: 'var(--radius)', padding: '16px 20px', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="live-dot"></span>
          <span style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 15 }}>
            {live.length} match{live.length > 1 ? 'es' : ''} LIVE right now
          </span>
          <Link to={`/match/${live[0].id}`} className="btn btn-sm btn-danger" style={{ marginLeft: 'auto' }}>Watch Live</Link>
        </div>
      )}

      <div className="section-header">
        <h2 className="section-title">Matches</h2>
      </div>

      <div className="tabs" style={{ marginBottom: 24 }}>
        {['all', 'live', 'upcoming', 'completed'].map(f => (
          <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner"></div></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏏</div>
          <h3>No {filter !== 'all' ? filter : ''} matches found</h3>
          <p>Check back later for upcoming fixtures</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {filtered.map(m => <MatchCard key={m.id} match={m} />)}
        </div>
      )}
    </div>
  );
}
