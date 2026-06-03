import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { matchesAPI, scoringAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const BattingTable = ({ batsmen, title }) => (
  <div className="batting-card mb-4">
    <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <h4 style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 16 }}>{title} — Batting</h4>
    </div>
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Batter</th><th>Status</th><th style={{ textAlign: 'right' }}>R</th>
            <th style={{ textAlign: 'right' }}>B</th><th style={{ textAlign: 'right' }}>4s</th>
            <th style={{ textAlign: 'right' }}>6s</th><th style={{ textAlign: 'right' }}>SR</th>
          </tr>
        </thead>
        <tbody>
          {batsmen.filter(b => b.status !== 'yet_to_bat').length === 0 ? (
            <tr><td colSpan={7} style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>Innings not started</td></tr>
          ) : (
            batsmen.filter(b => b.status !== 'yet_to_bat').map(b => (
              <tr key={b.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <span className="highlight">{b.player_name}</span>
                    {b.is_striker && <span className="striker-indicator">▶ On Strike</span>}
                    {b.is_non_striker && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>non-striker</span>}
                  </div>
                  <div className="text-xs text-muted">{b.role}</div>
                </td>
                <td>
                  <span style={{
                    color: b.status === 'batting' ? 'var(--accent-green)'
                      : b.status === 'out' ? 'var(--accent-red)'
                      : b.status === 'retired_hurt' ? 'var(--accent-yellow)'
                      : 'var(--text-muted)',
                    fontSize: 12, fontWeight: 600
                  }}>{b.status === 'not_out' ? 'Not Out' : b.status === 'retired_hurt' ? 'Retired Hurt' : b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                  </span>
                  {b.dismissal_type && <div className="text-xs text-muted">{b.dismissal_type}</div>}
                </td>
                <td className="accent" style={{ textAlign: 'right' }}>{b.runs}</td>
                <td style={{ textAlign: 'right' }} className="highlight">{b.balls}</td>
                <td style={{ textAlign: 'right' }} className="text-muted">{b.fours}</td>
                <td style={{ textAlign: 'right', color: 'var(--accent-yellow)' }}>{b.sixes}</td>
                <td style={{ textAlign: 'right' }} className="highlight">{Number(b.strike_rate).toFixed(1)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

const BowlingTable = ({ bowlers, title }) => (
  <div className="batting-card mb-4">
    <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
      <h4 style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 16 }}>{title} — Bowling</h4>
    </div>
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Bowler</th><th style={{ textAlign: 'right' }}>O</th><th style={{ textAlign: 'right' }}>M</th>
            <th style={{ textAlign: 'right' }}>R</th><th style={{ textAlign: 'right' }}>W</th><th style={{ textAlign: 'right' }}>ER</th>
          </tr>
        </thead>
        <tbody>
          {bowlers.length === 0 ? (
            <tr><td colSpan={6} style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No bowlers yet</td></tr>
          ) : bowlers.map(b => (
            <tr key={b.id}>
              <td>
                <div className="flex items-center gap-2">
                  <span className="highlight">{b.player_name}</span>
                  {b.is_current_bowler && <span className="striker-indicator" style={{ background: 'rgba(55,66,250,0.2)', color: '#7986ff' }}>Bowling</span>}
                </div>
                <div className="text-xs text-muted">{b.role}</div>
              </td>
              <td style={{ textAlign: 'right' }} className="highlight">{Number(b.overs).toFixed(1)}</td>
              <td style={{ textAlign: 'right' }} className="text-muted">{b.maidens}</td>
              <td style={{ textAlign: 'right' }} className="highlight">{b.runs_given}</td>
              <td className="accent" style={{ textAlign: 'right' }}>{b.wickets}</td>
              <td style={{ textAlign: 'right', color: b.economy > 8 ? 'var(--accent-red)' : b.economy < 5 ? 'var(--accent-green)' : 'var(--text-secondary)' }}>
                {Number(b.economy).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const ScoreHeader = ({ teams, match }) => {
  const teamA = teams.find(t => t.side === 'A');
  const teamB = teams.find(t => t.side === 'B');
  return (
    <div style={{ background: 'linear-gradient(135deg, #0d1f35, #0a0e1a)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '24px', marginBottom: 24 }}>
      {match.toss_winner && (
        <p className="text-sm text-muted" style={{ marginBottom: 16 }}>
          🪙 <strong>{match.toss_winner}</strong> won the toss and elected to <strong>{match.toss_decision}</strong> first
        </p>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 20 }}>
        {[teamA, teamB].map((team, idx) => team ? (
          <div key={team.id} style={{ textAlign: idx === 0 ? 'left' : 'right' }}>
            <div style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 14, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>{team.name}</div>
            <div className="score-big">{team.total_runs}/{team.total_wickets}</div>
            <div className="score-overs">({Number(team.total_overs_played).toFixed(1)} ov)</div>
            {team.extras > 0 && <div className="text-xs text-muted mt-1">Extras: {team.extras}</div>}
          </div>
        ) : <div key={idx}></div>)}
        <div style={{ textAlign: 'center' }}>
          <span className={`badge ${match.status === 'live' ? 'badge-live' : match.status === 'completed' ? 'badge-completed' : 'badge-upcoming'}`}>
            {match.status === 'live' && <span className="live-dot" style={{ display: 'inline-block', marginRight: 6 }}></span>}
            {match.status}
          </span>
        </div>
      </div>
      {match.result && (
        <div style={{ marginTop: 16, padding: '10px 16px', background: 'var(--accent-green-dim)', borderRadius: 8, textAlign: 'center' }}>
          <span style={{ color: 'var(--accent-green)', fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 16 }}>🏆 {match.result}</span>
        </div>
      )}
    </div>
  );
};

export default function MatchDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [balls, setBalls] = useState([]);
  const [tab, setTab] = useState('scorecard');
  const [loading, setLoading] = useState(true);

  const load = () => {
    matchesAPI.getOne(id).then(r => setData(r.data)).catch(console.error).finally(() => setLoading(false));
    scoringAPI.getBalls(id).then(r => setBalls(r.data)).catch(() => {});
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 15000);
    return () => clearInterval(iv);
  }, [id]);

  if (loading) return <div className="loading-center"><div className="spinner"></div></div>;
  if (!data) return <div className="container page"><p>Match not found.</p></div>;

  const { match, teams, batting, bowling, news } = data;

  const teamA = teams.find(t => t.side === 'A');
  const teamB = teams.find(t => t.side === 'B');

  const getBattingFor = (teamId) => batting.filter(b => b.team_id === teamId);
  const getBowlingFor = (teamId) => bowling.filter(b => b.team_id === teamId);

  // Group balls by over
  const overGroups = balls.reduce((acc, b) => {
    const key = b.over_number;
    if (!acc[key]) acc[key] = [];
    acc[key].push(b);
    return acc;
  }, {});

  const getBallClass = (b) => {
    if (b.is_wicket) return 'ball-W';
    if (b.extra_type === 'no_ball') return 'ball-NB';
    if (b.extra_type === 'wide') return 'ball-WD';
    return `ball-${b.runs}`;
  };

  const getBallLabel = (b) => {
    if (b.is_wicket) return 'W';
    if (b.extra_type === 'no_ball') return 'NB';
    if (b.extra_type === 'wide') return 'WD';
    return b.runs;
  };

  return (
    <div className="container page">
      <div className="flex items-center gap-3 mb-4">
        <Link to="/" className="btn btn-sm btn-secondary">← Back</Link>
        <h2 style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 22 }}>{match.title || 'Match Details'}</h2>
        {isAdmin && match.status !== 'completed' && (
          <Link to={`/admin/matches/${id}/scoring`} className="btn btn-sm btn-primary" style={{ marginLeft: 'auto' }}>
            ⚡ Update Score
          </Link>
        )}
      </div>

      <div className="text-sm text-muted flex gap-3 mb-4">
        <span>📍 {match.location}</span>
        <span>🏟️ {match.ground}</span>
        <span>⚙️ {match.total_overs} overs</span>
        <span>📅 {new Date(match.match_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
      </div>

      {teams.length > 0 && <ScoreHeader teams={teams} match={match} />}

      <div className="tabs">
        {['scorecard', 'overs', 'news'].map(t => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'scorecard' && (
        <div>
          {teamA && <>
            <BattingTable batsmen={getBattingFor(teamA.id)} title={teamA.name} />
            <BowlingTable bowlers={getBowlingFor(teamB?.id)} title={teamB?.name || 'Team B'} />
          </>}
          {teamB && <>
            <BattingTable batsmen={getBattingFor(teamB.id)} title={teamB.name} />
            <BowlingTable bowlers={getBowlingFor(teamA?.id)} title={teamA?.name || 'Team A'} />
          </>}
        </div>
      )}

      {tab === 'overs' && (
        <div>
          {Object.keys(overGroups).length === 0 ? (
            <div className="empty-state"><p>No balls recorded yet</p></div>
          ) : Object.entries(overGroups).reverse().map(([over, overBalls]) => {
            const runs = overBalls.reduce((s, b) => s + b.runs + (b.extra_type === 'no_ball' || b.extra_type === 'wide' ? 1 : 0), 0);
            return (
              <div key={over} className="card mb-3">
                <div className="flex items-center justify-between mb-3">
                  <span style={{ fontFamily: 'Rajdhani', fontWeight: 700 }}>Over {over}</span>
                  <span className="text-sm text-muted">{runs} runs</span>
                </div>
                <div className="ball-tracker">
                  {overBalls.map((b, i) => (
                    <div key={i} className={`ball ${getBallClass(b)}`} title={b.commentary}>
                      {getBallLabel(b)}
                    </div>
                  ))}
                </div>
                {overBalls[overBalls.length - 1] && (
                  <p className="text-xs text-muted mt-2">
                    {overBalls[overBalls.length - 1].batsman_name} vs {overBalls[overBalls.length - 1].bowler_name}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'news' && (
        <div>
          {news.length === 0 ? (
            <div className="empty-state"><p>No news updates yet</p></div>
          ) : news.map(n => (
            <div key={n.id} className="card mb-3">
              <h4 style={{ fontFamily: 'Rajdhani', fontSize: 17, marginBottom: 6 }}>{n.title}</h4>
              <p className="text-sm text-muted" style={{ lineHeight: 1.7 }}>{n.content}</p>
              <p className="text-xs text-muted mt-2">{new Date(n.created_at).toLocaleString('en-IN')}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
