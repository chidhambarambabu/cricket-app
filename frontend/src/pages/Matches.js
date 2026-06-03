import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const statusOrder = { live: 0, upcoming: 1, completed: 2 };

export default function Matches() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/matches').then(r => {
      const sorted = [...r.data].sort((a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9));
      setMatches(sorted);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? matches : matches.filter(m => m.status === filter);

  const fmtDate = (d) => new Date(d).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  return (
    <div className="container page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Matches</h1>
          <p className="page-subtitle">Live scores, upcoming fixtures & results</p>
        </div>
        <div className="flex gap-2">
          {['all','live','upcoming','completed'].map(f => (
            <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading matches...</p></div>}

      {!loading && filtered.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">🏏</div>
          <p>No {filter !== 'all' ? filter : ''} matches found</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map(match => (
          <div key={match.id} className={`match-card ${match.status}`} onClick={() => navigate(`/matches/${match.id}`)}>
            <div className="flex justify-between items-center mb-1">
              <span className={`badge badge-${match.status}`}>
                {match.status === 'live' ? '● LIVE' : match.status.toUpperCase()}
              </span>
              <span className="text-muted" style={{ fontSize: 12 }}>
                {match.no_of_overs} Overs · {match.ground}, {match.location}
              </span>
            </div>
            <h3 style={{ fontSize: 18, margin: '8px 0 4px' }}>{match.title || 'Cricket Match'}</h3>
            {match.toss_winner && (
              <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>
                🪙 {match.toss_winner} won toss & elected to {match.toss_decision} first
              </p>
            )}
            <div className="flex justify-between items-center mt-1">
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>📅 {fmtDate(match.match_date)}</span>
              <span className="text-accent" style={{ fontSize: 12, fontWeight: 600 }}>View Details →</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
