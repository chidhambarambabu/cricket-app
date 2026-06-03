import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

export default function AdminMatches() {
  const [matches, setMatches] = useState([]);
  const [players, setPlayers] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showTeam, setShowTeam] = useState(null); // match object
  const [showToss, setShowToss] = useState(null);
  const [msg, setMsg] = useState(null);
  const navigate = useNavigate();

  const [form, setForm] = useState({ title: '', no_of_overs: 20, location: '', ground: '', match_date: '' });
  const [teamForm, setTeamForm] = useState({ team_name: '', team_label: 'A', player_ids: [] });
  const [tossForm, setTossForm] = useState({ toss_winner: '', toss_decision: 'bat' });

  const fetchAll = () => {
    api.get('/matches').then(r => setMatches(r.data));
    api.get('/players').then(r => setPlayers(r.data));
  };
  useEffect(() => { fetchAll(); }, []);

  const createMatch = async () => {
    try {
      await api.post('/matches', form);
      setMsg({ type: 'success', text: 'Match created!' });
      setShowCreate(false);
      fetchAll();
    } catch (e) {
      setMsg({ type: 'error', text: e.response?.data?.error || 'Error' });
    }
  };

  const updateStatus = async (match, status) => {
    await api.put(`/matches/${match.id}`, { ...match, status });
    fetchAll();
  };

  const createTeam = async () => {
    try {
      await api.post(`/matches/${showTeam.id}/teams`, teamForm);
      setMsg({ type: 'success', text: `Team ${teamForm.team_label} created!` });
      setTeamForm({ team_name: '', team_label: 'B', player_ids: [] });
      fetchAll();
    } catch (e) {
      setMsg({ type: 'error', text: e.response?.data?.error || 'Error' });
    }
  };

  const saveToss = async () => {
    try {
      await api.put(`/matches/${showToss.id}/toss`, tossForm);
      setMsg({ type: 'success', text: 'Toss updated!' });
      setShowToss(null);
      fetchAll();
    } catch (e) {
      setMsg({ type: 'error', text: 'Error' });
    }
  };

  const togglePlayer = (id) => {
    setTeamForm(f => ({
      ...f,
      player_ids: f.player_ids.includes(id) ? f.player_ids.filter(x => x !== id) : [...f.player_ids, id]
    }));
  };

  return (
    <div className="container page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Manage Matches</h1>
          <p className="page-subtitle">Create and manage cricket matches</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Match</button>
      </div>

      {msg && <div className={`alert alert-${msg.type}`} onClick={() => setMsg(null)} style={{ cursor: 'pointer' }}>{msg.text} ✕</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {matches.map(match => (
          <div key={match.id} className="card">
            <div className="flex justify-between items-center mb-2">
              <div>
                <h3 style={{ fontSize: 18 }}>{match.title || 'Cricket Match'}</h3>
                <p className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>
                  {match.ground}, {match.location} · {match.no_of_overs} Overs · {new Date(match.match_date).toLocaleString()}
                </p>
              </div>
              <span className={`badge badge-${match.status}`}>{match.status.toUpperCase()}</span>
            </div>

            {match.toss_winner && (
              <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>
                🪙 {match.toss_winner} won toss → {match.toss_decision} first
              </p>
            )}

            <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => { setShowTeam(match); setTeamForm({ team_name: '', team_label: 'A', player_ids: [] }); }}>
                👥 Add Team
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => { setShowToss(match); setTossForm({ toss_winner: '', toss_decision: 'bat' }); }}>
                🪙 Set Toss
              </button>
              {match.status === 'upcoming' && (
                <button className="btn btn-warning btn-sm" onClick={() => updateStatus(match, 'live')}>▶ Start Match</button>
              )}
              {match.status === 'live' && (
                <>
                  <button className="btn btn-primary btn-sm" onClick={() => navigate(`/admin/score/${match.id}`)}>
                    🏏 Update Score
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => updateStatus(match, 'completed')}>✓ End Match</button>
                </>
              )}
              {match.status === 'completed' && (
                <span className="text-muted" style={{ fontSize: 12, padding: '5px 0' }}>Match completed</span>
              )}
              <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/matches/${match.id}`)}>👁 View</button>
            </div>
          </div>
        ))}
      </div>

      {/* Create Match Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Match</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Match Title</label>
              <input className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. India vs Australia T20" />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">No. of Overs</label>
                <input className="form-control" type="number" value={form.no_of_overs} onChange={e => setForm({ ...form, no_of_overs: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Date & Time</label>
                <input className="form-control" type="datetime-local" value={form.match_date} onChange={e => setForm({ ...form, match_date: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input className="form-control" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="e.g. Mumbai, India" />
            </div>
            <div className="form-group">
              <label className="form-label">Ground</label>
              <input className="form-control" value={form.ground} onChange={e => setForm({ ...form, ground: e.target.value })} placeholder="e.g. Wankhede Stadium" />
            </div>
            <div className="flex gap-2 mt-2">
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={createMatch}>Create Match</button>
              <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Create Team Modal */}
      {showTeam && (
        <div className="modal-overlay" onClick={() => setShowTeam(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Team – {showTeam.title}</h2>
              <button className="modal-close" onClick={() => setShowTeam(null)}>✕</button>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Team Name</label>
                <input className="form-control" value={teamForm.team_name} onChange={e => setTeamForm({ ...teamForm, team_name: e.target.value })} placeholder="e.g. India" />
              </div>
              <div className="form-group">
                <label className="form-label">Team Label</label>
                <select className="form-control" value={teamForm.team_label} onChange={e => setTeamForm({ ...teamForm, team_label: e.target.value })}>
                  <option value="A">Team A</option>
                  <option value="B">Team B</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Select Players ({teamForm.player_ids.length} selected)</label>
              <div style={{ maxHeight: 250, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                {players.map(p => (
                  <div key={p.id}
                    onClick={() => togglePlayer(p.id)}
                    style={{
                      padding: '10px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between',
                      borderBottom: '1px solid var(--border)',
                      background: teamForm.player_ids.includes(p.id) ? 'rgba(0,212,170,0.08)' : 'transparent'
                    }}>
                    <span style={{ fontWeight: teamForm.player_ids.includes(p.id) ? 700 : 400 }}>{p.name}</span>
                    <div className="flex gap-2 items-center">
                      <span style={{ fontSize: 11, color: 'var(--muted)' }}>{p.role}</span>
                      {teamForm.player_ids.includes(p.id) && <span className="text-accent">✓</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={createTeam}>Create Team</button>
              <button className="btn btn-ghost" onClick={() => setShowTeam(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Toss Modal */}
      {showToss && (
        <div className="modal-overlay" onClick={() => setShowToss(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Toss Result</h2>
              <button className="modal-close" onClick={() => setShowToss(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Toss Winner</label>
              <input className="form-control" value={tossForm.toss_winner} onChange={e => setTossForm({ ...tossForm, toss_winner: e.target.value })} placeholder="Enter team name" />
            </div>
            <div className="form-group">
              <label className="form-label">Elected to</label>
              <select className="form-control" value={tossForm.toss_decision} onChange={e => setTossForm({ ...tossForm, toss_decision: e.target.value })}>
                <option value="bat">Bat First</option>
                <option value="bowl">Bowl First</option>
              </select>
            </div>
            <div className="flex gap-2 mt-2">
              <button className="btn btn-warning" style={{ flex: 1 }} onClick={saveToss}>Save Toss</button>
              <button className="btn btn-ghost" onClick={() => setShowToss(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
