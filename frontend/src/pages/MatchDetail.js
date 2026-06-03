import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import api from '../utils/api';

const strikeRate = (runs, balls) => balls === 0 ? '0.00' : ((runs / balls) * 100).toFixed(1);
const economy = (runs, overs) => {
  const o = parseFloat(overs) || 0;
  return o === 0 ? '0.00' : (runs / o).toFixed(2);
};
const ballsToOvers = (balls) => `${Math.floor(balls / 6)}.${balls % 6}`;

function BattingCard({ players }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Batsman</th>
            <th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {players.map(p => (
            <tr key={p.player_id}>
              <td>
                {p.is_striker && <span className="striker-indicator" title="On Strike" />}
                {p.is_non_striker && <span style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--muted)', borderRadius: '50%', marginRight: 6 }} />}
                <span style={{ fontWeight: p.is_striker ? 700 : 400 }}>{p.name}</span>
                <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 6 }}>({p.role})</span>
              </td>
              <td className="fw-bold text-accent">{p.runs}</td>
              <td>{p.balls}</td>
              <td>{p.fours}</td>
              <td>{p.sixes}</td>
              <td>{strikeRate(p.runs, p.balls)}</td>
              <td>
                {p.is_out ? <span className="text-danger" style={{ fontSize: 12 }}>{p.dismissal_type || 'Out'}</span>
                  : p.is_retired_hurt ? <span className="text-warning" style={{ fontSize: 12 }}>Retired Hurt</span>
                  : p.is_striker ? <span className="text-accent" style={{ fontSize: 12 }}>● Batting</span>
                  : p.is_non_striker ? <span style={{ fontSize: 12, color: 'var(--muted)' }}>Non Striker</span>
                  : <span style={{ fontSize: 12, color: 'var(--muted)' }}>—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BowlingCard({ players }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Bowler</th>
            <th>O</th><th>M</th><th>R</th><th>W</th><th>ER</th>
          </tr>
        </thead>
        <tbody>
          {players.map(p => (
            <tr key={p.player_id}>
              <td>
                {p.is_current_bowler && <span className="striker-indicator" />}
                <span style={{ fontWeight: p.is_current_bowler ? 700 : 400 }}>{p.name}</span>
              </td>
              <td>{p.overs}</td>
              <td>{p.maidens}</td>
              <td className="fw-bold text-accent">{p.runs}</td>
              <td className="fw-bold text-danger">{p.wickets}</td>
              <td>{economy(p.runs, p.overs)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BallRow({ balls }) {
  const last12 = balls.slice(-12);
  const getBallClass = (b) => {
    if (b.is_wicket) return 'ball ball-w';
    if (b.is_no_ball) return 'ball ball-nb';
    if (b.runs === 4) return 'ball ball-4';
    if (b.runs === 6) return 'ball ball-6';
    if (b.runs === 0) return 'ball ball-0';
    return 'ball ball-other';
  };
  const label = (b) => b.is_wicket ? 'W' : b.is_no_ball ? 'NB' : b.runs;

  return (
    <div>
      <div className="text-muted mb-1" style={{ fontSize: 12, fontWeight: 600 }}>RECENT BALLS</div>
      <div className="ball-row">
        {last12.map((b, i) => (
          <div key={i} className={getBallClass(b)} title={b.description || ''}>
            {label(b)}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MatchDetail() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [tab, setTab] = useState('scorecard');
  const [loading, setLoading] = useState(true);

  const fetchMatch = useCallback(() => {
    api.get(`/matches/${id}`).then(r => setMatch(r.data)).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchMatch();
    const interval = setInterval(fetchMatch, 10000); // Auto-refresh every 10s for live
    return () => clearInterval(interval);
  }, [fetchMatch]);

  if (loading) return <div className="container page empty-state"><div className="empty-state-icon">⏳</div><p>Loading match...</p></div>;
  if (!match) return <div className="container page empty-state"><p>Match not found</p></div>;

  const fmtDate = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="container page">
      {/* Match Header */}
      <div className="card mb-2">
        <div className="flex justify-between items-center mb-2">
          <span className={`badge badge-${match.status}`}>
            {match.status === 'live' ? '● LIVE' : match.status.toUpperCase()}
          </span>
          <span className="text-muted" style={{ fontSize: 12 }}>{match.no_of_overs} Overs · {match.ground}, {match.location}</span>
        </div>
        <h2 style={{ fontSize: 28, marginBottom: 8 }}>{match.title || 'Cricket Match'}</h2>
        <p className="text-muted" style={{ fontSize: 13 }}>📅 {fmtDate(match.match_date)}</p>
        {match.toss_winner && (
          <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--bg3)', borderRadius: 8, fontSize: 13 }}>
            🪙 <strong>{match.toss_winner}</strong> won the toss & elected to <strong>{match.toss_decision}</strong> first
          </div>
        )}

        {/* Team Score Summary */}
        <div className="grid-2 mt-2" style={{ marginTop: 16 }}>
          {match.teams?.map(team => (
            <div key={team.id} style={{ padding: '16px', background: 'var(--bg3)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <div className="flex justify-between items-center mb-1">
                <span style={{ fontWeight: 700, fontSize: 16 }}>{team.team_name}</span>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--muted)', fontSize: 11 }}>Team {team.team_label}</span>
              </div>
              <div className="score-big">{team.total_runs}/{team.total_wickets}</div>
              <div className="score-overs">({ballsToOvers(team.total_balls)} ov) · Extras: {team.extras}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Ball row */}
      {match.balls?.length > 0 && (
        <div className="card mb-2">
          <BallRow balls={match.balls} />
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        {['scorecard', 'bowling', 'ball-by-ball', 'news'].map(t => (
          <div key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t === 'scorecard' ? 'Batting' : t === 'bowling' ? 'Bowling' : t === 'ball-by-ball' ? 'Ball by Ball' : 'News'}
          </div>
        ))}
      </div>

      {tab === 'scorecard' && match.teams?.map(team => (
        <div key={team.id} className="card mb-2">
          <div className="card-header">
            <h3 className="card-title">{team.team_name} – Batting</h3>
            <span className="text-muted" style={{ fontSize: 13 }}>{team.total_runs}/{team.total_wickets} ({ballsToOvers(team.total_balls)} ov)</span>
          </div>
          {team.batting?.length ? <BattingCard players={team.batting} /> : <p className="text-muted">No batting data</p>}
        </div>
      ))}

      {tab === 'bowling' && match.teams?.map(team => (
        <div key={team.id} className="card mb-2">
          <div className="card-header">
            <h3 className="card-title">{team.team_name} – Bowling</h3>
          </div>
          {team.bowling?.length ? <BowlingCard players={team.bowling} /> : <p className="text-muted">No bowling data</p>}
        </div>
      ))}

      {tab === 'ball-by-ball' && (
        <div className="card">
          <div className="card-header"><h3 className="card-title">Ball by Ball Commentary</h3></div>
          {match.balls?.length === 0 && <p className="text-muted">No deliveries recorded yet</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[...match.balls].reverse().map((ball, i) => (
              <div key={i} style={{ padding: '10px 14px', background: 'var(--bg3)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: 'var(--muted)', fontSize: 12, minWidth: 50 }}>Ov {ball.over_number}.{ball.ball_number}</span>
                <div className={`ball ${ball.is_wicket ? 'ball-w' : ball.is_no_ball ? 'ball-nb' : ball.runs === 4 ? 'ball-4' : ball.runs === 6 ? 'ball-6' : ball.runs === 0 ? 'ball-0' : 'ball-other'}`} style={{ width: 28, height: 28, fontSize: 11, flexShrink: 0 }}>
                  {ball.is_wicket ? 'W' : ball.is_no_ball ? 'NB' : ball.runs}
                </div>
                <div>
                  <span style={{ fontWeight: 600 }}>{ball.batsman_name}</span>
                  <span className="text-muted"> off </span>
                  <span>{ball.bowler_name}</span>
                  {ball.description && <span className="text-muted"> · {ball.description}</span>}
                </div>
                {ball.is_bye && <span className="badge" style={{ background: 'rgba(100,116,139,0.1)', color: 'var(--muted)' }}>Bye</span>}
                {ball.is_leg_bye && <span className="badge" style={{ background: 'rgba(100,116,139,0.1)', color: 'var(--muted)' }}>Leg Bye</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'news' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {match.news?.length === 0 && <p className="text-muted">No news for this match</p>}
          {match.news?.map(n => (
            <div key={n.id} className="card">
              <h3 style={{ fontSize: 16, marginBottom: 8 }}>{n.title}</h3>
              <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>{n.content}</p>
              <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 10 }}>
                {new Date(n.created_at).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
