import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { matchesAPI, teamsAPI, playersAPI } from '../../utils/api';

export default function AdminMatchSetup() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [teams, setTeams] = useState([]);
  const [allPlayers, setAllPlayers] = useState([]);
  const [tossForm, setTossForm] = useState({ toss_winner: '', toss_decision: 'Bat' });
  const [newTeam, setNewTeam] = useState({ name: '', side: 'A' });

  const loadAll = async () => {
    const [m, t, p] = await Promise.all([matchesAPI.getOne(id), teamsAPI.getByMatch(id), playersAPI.getAll()]);
    setMatch(m.data.match);
    setTeams(t.data);
    setAllPlayers(p.data);
    if (m.data.match.toss_winner) setTossForm({ toss_winner: m.data.match.toss_winner, toss_decision: m.data.match.toss_decision || 'Bat' });
  };

  useEffect(() => { loadAll(); }, []);

  const createTeam = async () => {
    if (!newTeam.name) return toast.error('Team name required');
    if (teams.find(t => t.side === newTeam.side)) return toast.error(`Team ${newTeam.side} already exists`);
    await teamsAPI.create({ match_id: id, ...newTeam });
    toast.success('Team created'); loadAll();
  };

  const addPlayer = async (teamId, playerId) => {
    const team = teams.find(t => t.id === teamId);
    const existingIds = (team?.players || []).filter(p => p.id).map(p => p.id);
    if (existingIds.includes(playerId)) return toast.error('Already in team');
    try {
      await teamsAPI.addPlayer(teamId, { player_id: playerId, batting_order: existingIds.length + 1 });
      toast.success('Player added'); loadAll();
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const removePlayer = async (teamId, playerId) => {
    await teamsAPI.removePlayer(teamId, playerId);
    toast.success('Removed'); loadAll();
  };

  const saveToss = async () => {
    if (!tossForm.toss_winner) return toast.error('Enter toss winner');
    await matchesAPI.updateToss(id, tossForm);
    toast.success('Toss updated'); loadAll();
  };

  const getAvailablePlayers = (teamId) => {
    const team = teams.find(t => t.id === teamId);
    const usedIds = (team?.players || []).filter(p => p.id).map(p => p.id);
    return allPlayers.filter(p => !usedIds.includes(p.id));
  };

  if (!match) return <div className="loading-center"><div className="spinner"></div></div>;

  return (
    <div className="container page">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/admin/matches" className="btn btn-sm btn-secondary">← Matches</Link>
        <h2 style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 22 }}>Setup: {match.title || 'Match'}</h2>
      </div>

      {/* Toss */}
      <div className="card mb-6">
        <h3 className="section-title mb-4">Toss Result</h3>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Toss Winner (Team Name)</label>
            <input className="form-control" value={tossForm.toss_winner}
              onChange={e => setTossForm({ ...tossForm, toss_winner: e.target.value })}
              placeholder="e.g. India" list="team-names" />
            <datalist id="team-names">{teams.map(t => <option key={t.id} value={t.name} />)}</datalist>
          </div>
          <div className="form-group">
            <label className="form-label">Elected to</label>
            <select className="form-control" value={tossForm.toss_decision}
              onChange={e => setTossForm({ ...tossForm, toss_decision: e.target.value })}>
              <option value="Bat">Bat First</option>
              <option value="Bowl">Bowl First</option>
            </select>
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" onClick={saveToss}>Save Toss</button>
        </div>
      </div>

      {/* Create Team */}
      {teams.length < 2 && (
        <div className="card mb-6">
          <h3 className="section-title mb-4">Create Team</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Team Name</label>
              <input className="form-control" value={newTeam.name}
                onChange={e => setNewTeam({ ...newTeam, name: e.target.value })} placeholder="e.g. India" />
            </div>
            <div className="form-group">
              <label className="form-label">Side</label>
              <select className="form-control" value={newTeam.side}
                onChange={e => setNewTeam({ ...newTeam, side: e.target.value })}>
                {!teams.find(t => t.side === 'A') && <option value="A">Team A</option>}
                {!teams.find(t => t.side === 'B') && <option value="B">Team B</option>}
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" onClick={createTeam}>Create Team</button>
          </div>
        </div>
      )}

      {/* Team squads */}
      <div className="grid-2">
        {teams.map(team => {
          const teamPlayers = (team.players || []).filter(p => p.id);
          const available = getAvailablePlayers(team.id);
          return (
            <div key={team.id} className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 18 }}>
                  {team.name} <span className="text-muted text-sm">(Team {team.side})</span>
                </h3>
                <span className="badge badge-upcoming">{teamPlayers.length} players</span>
              </div>

              {/* Current players */}
              <div style={{ marginBottom: 16 }}>
                {teamPlayers.length === 0 && <p className="text-sm text-muted">No players added</p>}
                {teamPlayers.map((p, i) => (
                  <div key={p.id} className="flex items-center justify-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <span className="text-sm highlight">{i + 1}. {p.name}</span>
                      <span className="text-xs text-muted" style={{ marginLeft: 8 }}>{p.role}</span>
                    </div>
                    <button className="btn-icon" onClick={() => removePlayer(team.id, p.id)} style={{ fontSize: 12, padding: '4px 8px' }}>✕</button>
                  </div>
                ))}
              </div>

              {/* Add player dropdown */}
              {available.length > 0 && teamPlayers.length < 11 && (
                <div className="form-group">
                  <label className="form-label">Add Player</label>
                  <select className="form-control" onChange={e => { if (e.target.value) addPlayer(team.id, e.target.value); e.target.value = ''; }} defaultValue="">
                    <option value="">Select player...</option>
                    {available.map(p => <option key={p.id} value={p.id}>{p.name} ({p.role})</option>)}
                  </select>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {teams.length === 2 && (
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <Link to={`/admin/matches/${id}/scoring`} className="btn btn-primary" style={{ padding: '12px 32px', fontSize: 16 }}>
            ⚡ Start Scoring →
          </Link>
        </div>
      )}
    </div>
  );
}
