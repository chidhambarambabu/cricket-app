import React, { useEffect, useState } from 'react';
import api from '../utils/api';

const ROLES = ['Batsman', 'Bowler', 'Allrounder', 'Bat & Wk'];

export default function AdminPlayers() {
  const [players, setPlayers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editPlayer, setEditPlayer] = useState(null);
  const [form, setForm] = useState({ name: '', role: 'Batsman' });
  const [msg, setMsg] = useState(null);

  const fetch = () => api.get('/players').then(r => setPlayers(r.data));
  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setEditPlayer(null); setForm({ name: '', role: 'Batsman' }); setShowModal(true); };
  const openEdit = (p) => { setEditPlayer(p); setForm({ name: p.name, role: p.role }); setShowModal(true); };

  const save = async () => {
    try {
      if (editPlayer) {
        await api.put(`/players/${editPlayer.id}`, form);
        setMsg({ type: 'success', text: 'Player updated' });
      } else {
        await api.post('/players', form);
        setMsg({ type: 'success', text: 'Player created' });
      }
      setShowModal(false);
      fetch();
    } catch (e) {
      setMsg({ type: 'error', text: e.response?.data?.error || 'Error saving' });
    }
  };

  const del = async (id) => {
    if (!window.confirm('Delete this player?')) return;
    await api.delete(`/players/${id}`);
    fetch();
  };

  const roleColor = { Batsman: 'var(--blue)', Bowler: 'var(--red)', Allrounder: 'var(--accent)', 'Bat & Wk': 'var(--accent2)' };

  return (
    <div className="container page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Players</h1>
          <p className="page-subtitle">Manage all cricket players</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Player</button>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Player Name</th>
                <th>Role</th>
                <th>Added</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p, i) => (
                <tr key={p.id}>
                  <td className="text-muted">{i + 1}</td>
                  <td className="fw-bold">{p.name}</td>
                  <td>
                    <span className="badge" style={{ background: `${roleColor[p.role]}20`, color: roleColor[p.role], border: `1px solid ${roleColor[p.role]}40` }}>
                      {p.role}
                    </span>
                  </td>
                  <td className="text-muted" style={{ fontSize: 12 }}>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => del(p.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {players.length === 0 && (
                <tr><td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: 32 }}>No players yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editPlayer ? 'Edit Player' : 'Add Player'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Player Name</label>
              <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Enter player name" />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-control" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                {ROLES.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div className="flex gap-2" style={{ marginTop: 20 }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={save}>
                {editPlayer ? 'Update' : 'Create'}
              </button>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
