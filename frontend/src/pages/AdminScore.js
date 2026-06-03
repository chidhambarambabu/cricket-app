import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';

export default function AdminScore() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [msg, setMsg] = useState(null);
  const [activeTeam, setActiveTeam] = useState(null);
  const [tab, setTab] = useState('ball');

  // Ball entry state
  const [ball, setBall] = useState({ runs: 0, is_wicket: false, is_no_ball: false, is_bye: false, is_leg_bye: false, extra_runs: 0, description: '', dismissal_type: 'Bowled' });
  const [batsman1, setBatsman1] = useState('');
  const [batsman2, setBatsman2] = useState('');
  const [bowler, setBowler] = useState('');

  // News form
  const [newsForm, setNewsForm] = useState({ title: '', content: '' });

  const fetchMatch = useCallback(() => {
    api.get(`/matches/${id}`).then(r => {
      setMatch(r.data);
      if (!activeTeam && r.data.teams?.length) setActiveTeam(r.data.teams[0].id);
    });
  }, [id, activeTeam]);

  useEffect(() => { fetchMatch(); }, [fetchMatch]);

  const showMsg = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg(null), 3000); };

  const submitBall = async () => {
    if (!batsman1 || !bowler) return showMsg('error', 'Select striker batsman and bowler');
    try {
      await api.post(`/matches/${id}/ball`, {
        team_id: activeTeam, batsman_id: batsman1, bowler_id: bowler, ...ball
      });
      setBall({ runs: 0, is_wicket: false, is_no_ball: false, is_bye: false, is_leg_bye: false, extra_runs: 0, description: '', dismissal_type: 'Bowled' });
      showMsg('success', 'Ball recorded!');
      fetchMatch();
    } catch (e) {
      showMsg('error', e.response?.data?.error || 'Error');
    }
  };

  const setStriker = async () => {
    try {
      await api.post(`/matches/${id}/striker`, { team_id: activeTeam, striker_id: batsman1, non_striker_id: batsman2 });
      showMsg('success', 'Striker updated');
      fetchMatch();
    } catch (e) { showMsg('error', 'Error'); }
  };

  const setBowlerNow = async () => {
    if (!bowler) return;
    try {
      await api.post(`/matches/${id}/bowler`, { team_id: activeTeam, bowler_id: bowler });
      showMsg('success', 'Bowler set');
      fetchMatch();
    } catch (e) { showMsg('error', 'Error'); }
  };

  const swap = async () => {
    try {
      await api.post(`/matches/${id}/swap`, { team_id: activeTeam });
      showMsg('success', 'Batsmen swapped!');
      fetchMatch();
    } catch (e) { showMsg('error', 'Error'); }
  };

  const retire = async (playerId) => {
    if (!window.confirm('Mark player as Retired Hurt?')) return;
    try {
      await api.post(`/matches/${id}/retire`, { team_id: activeTeam, player_id: playerId });
      showMsg('success', 'Retired Hurt marked');
      fetchMatch();
    } catch (e) { showMsg('error', 'Error'); }
  };

  const postNews = async () => {
    if (!newsForm.title || !newsForm.content) return showMsg('error', 'Title and content required');
    try {
      await api.post('/news', { match_id: id, ...newsForm });
      setNewsForm({ title: '', content: '' });
      showMsg('success', 'News posted!');
      fetchMatch();
    } catch (e) { showMsg('error', 'Error'); }
  };

  const deleteNews = async (nid) => {
    await api.delete(`/news/${nid}`);
    fetchMatch();
  };

  if (!match) return <div className="container page empty-state"><p>Loading...</p></div>;

  const currentTeam = match.teams?.find(t => t.id === activeTeam);
  const allPlayers = currentTeam?.players || [];
  const battingPlayers = currentTeam?.batting || [];
  const bowlingPlayers = currentTeam?.bowling || [];

  const runBtns = [0, 1, 2, 3, 4, 5, 6];
  const ballsToOvers = (balls) => `${Math.floor(balls / 6)}.${balls % 6}`;

  return (
    <div className="container page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Live Scoring</h1>
          <p className="page-subtitle">{match.title}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/matches/${id}`)}>👁 View Match</button>
          <button className="btn btn-ghost btn-sm" onClick={fetchMatch}>↻ Refresh</button>
        </div>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* Team Selector + Scores */}
      <div className="grid-2 mb-2" style={{ marginBottom: 16 }}>
        {match.teams?.map(team => (
          <div key={team.id}
            className="card"
            style={{ cursor: 'pointer', border: activeTeam === team.id ? '2px solid var(--accent)' : '1px solid var(--border)' }}
            onClick={() => setActiveTeam(team.id)}>
            <div className="flex justify-between items-center">
              <span style={{ fontWeight: 700 }}>{team.team_name}</span>
              <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: 'var(--accent)' }}>
                {team.total_runs}/{team.total_wickets}
              </span>
            </div>
            <div className="text-muted" style={{ fontSize: 12 }}>({ballsToOvers(team.total_balls)} ov) · Extras: {team.extras}</div>
            {activeTeam === team.id && <div className="text-accent" style={{ fontSize: 11, marginTop: 6, fontWeight: 600 }}>● ACTIVE</div>}
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="tabs">
        {['ball', 'batsmen', 'news'].map(t => (
          <div key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t === 'ball' ? '🏏 Ball Entry' : t === 'batsmen' ? '👥 Batsmen / Bowler' : '📰 News'}
          </div>
        ))}
      </div>

      {tab === 'ball' && (
        <div className="grid-2" style={{ gap: 20 }}>
          <div>
            <div className="card">
              <h3 style={{ marginBottom: 16, fontSize: 18 }}>Ball Entry</h3>

              <div className="form-group">
                <label className="form-label">Striker Batsman</label>
                <select className="form-control" value={batsman1} onChange={e => setBatsman1(e.target.value)}>
                  <option value="">Select Striker</option>
                  {allPlayers.map(p => <option key={p.player_id} value={p.player_id}>{p.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Current Bowler</label>
                <select className="form-control" value={bowler} onChange={e => setBowler(e.target.value)}>
                  <option value="">Select Bowler</option>
                  {allPlayers.filter(p => p.role === 'Bowler' || p.role === 'Allrounder').map(p =>
                    <option key={p.player_id} value={p.player_id}>{p.name}</option>
                  )}
                  {allPlayers.map(p => <option key={`all-${p.player_id}`} value={p.player_id}>— {p.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Runs</label>
                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  {runBtns.map(r => (
                    <button key={r}
                      className={`btn ${ball.runs === r && !ball.is_wicket ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ width: 44, height: 44, padding: 0, justifyContent: 'center', fontWeight: 700 }}
                      onClick={() => setBall({ ...ball, runs: r, is_wicket: false })}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Extras & Events</label>
                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  {[
                    { key: 'is_no_ball', label: 'No Ball', color: 'var(--accent2)' },
                    { key: 'is_bye', label: 'Bye', color: 'var(--blue)' },
                    { key: 'is_leg_bye', label: 'Leg Bye', color: 'var(--blue)' },
                    { key: 'is_wicket', label: 'Wicket', color: 'var(--red)' },
                  ].map(({ key, label, color }) => (
                    <button key={key}
                      onClick={() => setBall({ ...ball, [key]: !ball[key] })}
                      className="btn btn-sm"
                      style={{ background: ball[key] ? `${color}20` : 'transparent', color: ball[key] ? color : 'var(--muted)', border: `1px solid ${ball[key] ? color : 'var(--border)'}` }}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {ball.is_wicket && (
                <div className="form-group">
                  <label className="form-label">Dismissal Type</label>
                  <select className="form-control" value={ball.dismissal_type} onChange={e => setBall({ ...ball, dismissal_type: e.target.value })}>
                    {['Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket', 'Obstructing Field'].map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Description (optional)</label>
                <input className="form-control" value={ball.description} onChange={e => setBall({ ...ball, description: e.target.value })} placeholder="e.g. Driven through covers" />
              </div>

              <div className="flex gap-2" style={{ marginTop: 8 }}>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitBall}>
                  ✓ Record Ball
                </button>
                <button className="btn btn-warning btn-sm" title="Swap batsmen" onClick={swap}>⇄ Swap</button>
              </div>
            </div>
          </div>

          {/* Current Scorecard Panel */}
          <div>
            <div className="card mb-2">
              <h3 style={{ marginBottom: 12, fontSize: 16 }}>Batting ({currentTeam?.team_name})</h3>
              {battingPlayers.filter(p => p.is_striker || p.is_non_striker || (!p.is_out && !p.is_retired_hurt)).map(p => (
                <div key={p.player_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    {p.is_striker && <span className="striker-indicator" />}
                    <span style={{ fontWeight: p.is_striker ? 700 : 400 }}>{p.name}</span>
                  </div>
                  <div className="flex gap-2 items-center">
                    <span className="text-accent fw-bold">{p.runs}({p.balls})</span>
                    <button className="btn btn-ghost btn-sm" style={{ fontSize: 10, padding: '3px 6px' }} onClick={() => retire(p.player_id)}>RH</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 12, fontSize: 16 }}>Bowling</h3>
              {bowlingPlayers.map(p => (
                <div key={p.player_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    {p.is_current_bowler && <span className="striker-indicator" />}
                    <span style={{ fontWeight: p.is_current_bowler ? 700 : 400 }}>{p.name}</span>
                  </div>
                  <span className="text-muted" style={{ fontSize: 13 }}>{p.overs}-{p.maidens}-{p.runs}-{p.wickets}</span>
                </div>
              ))}
              {bowlingPlayers.length === 0 && <p className="text-muted" style={{ fontSize: 13 }}>No bowlers yet</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'batsmen' && (
        <div className="card" style={{ maxWidth: 480 }}>
          <h3 style={{ marginBottom: 16 }}>Set Striker / Non-Striker</h3>
          <div className="form-group">
            <label className="form-label">Striker Batsman</label>
            <select className="form-control" value={batsman1} onChange={e => setBatsman1(e.target.value)}>
              <option value="">Select Striker</option>
              {allPlayers.map(p => <option key={p.player_id} value={p.player_id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Non-Striker Batsman</label>
            <select className="form-control" value={batsman2} onChange={e => setBatsman2(e.target.value)}>
              <option value="">Select Non-Striker</option>
              {allPlayers.map(p => <option key={p.player_id} value={p.player_id}>{p.name}</option>)}
            </select>
          </div>
          <button className="btn btn-primary" style={{ width: '100%', marginBottom: 12 }} onClick={setStriker}>Set Batsmen</button>

          <div className="divider" />
          <h3 style={{ margin: '16px 0 12px' }}>Set Current Bowler</h3>
          <div className="form-group">
            <label className="form-label">Bowler</label>
            <select className="form-control" value={bowler} onChange={e => setBowler(e.target.value)}>
              <option value="">Select Bowler</option>
              {allPlayers.map(p => <option key={p.player_id} value={p.player_id}>{p.name} ({p.role})</option>)}
            </select>
          </div>
          <button className="btn btn-warning" style={{ width: '100%' }} onClick={setBowlerNow}>Set Bowler</button>
        </div>
      )}

      {tab === 'news' && (
        <div>
          <div className="card mb-2">
            <h3 style={{ marginBottom: 16, fontSize: 18 }}>Post Match News</h3>
            <div className="form-group">
              <label className="form-label">Headline</label>
              <input className="form-control" value={newsForm.title} onChange={e => setNewsForm({ ...newsForm, title: e.target.value })} placeholder="Enter news headline" />
            </div>
            <div className="form-group">
              <label className="form-label">Content</label>
              <textarea className="form-control" rows={4} value={newsForm.content} onChange={e => setNewsForm({ ...newsForm, content: e.target.value })} placeholder="Write news content..." style={{ resize: 'vertical' }} />
            </div>
            <button className="btn btn-primary" onClick={postNews}>Post News</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {match.news?.map(n => (
              <div key={n.id} className="card flex justify-between items-center">
                <div>
                  <p className="fw-bold">{n.title}</p>
                  <p className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>{n.content.slice(0, 100)}...</p>
                </div>
                <button className="btn btn-danger btn-sm" onClick={() => deleteNews(n.id)}>Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
