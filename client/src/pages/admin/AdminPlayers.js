import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { playersAPI } from '../../utils/api';

const ROLES = ['Batsman', 'Bowler', 'Bat & Wk', 'Allrounder'];

const roleColor = { 'Batsman': '#7986ff', 'Bowler': 'var(--accent-red)', 'Bat & Wk': 'var(--accent-green)', 'Allrounder': 'var(--accent-yellow)' };

export default function AdminPlayers() {
  const [players, setPlayers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', role: 'Batsman' });
  const [search, setSearch] = useState('');

  const load = () => playersAPI.getAll().then(r => setPlayers(r.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async () => {
    if (!form.name.trim()) return toast.error('Name required');
    try {
      if (editing) {
        await playersAPI.update(editing.id, form);
        toast.success('Player updated');
      } else {
        await playersAPI.create(form);
        toast.success('Player created');
      }
      setShowModal(false); setEditing(null); setForm({ name: '', role: 'Batsman' });
      load();
    } catch { toast.error('Failed to save'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete player?')) return;
    await playersAPI.delete(id);
    toast.success('Deleted'); load();
  };

  const openEdit = (p) => { setEditing(p); setForm({ name: p.name, role: p.role }); setShowModal(true); };
  const openNew = () => { setEditing(null); setForm({ name: '', role: 'Batsman' }); setShowModal(true); };

  const filtered = players.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="container page">
      <div className="section-header mb-4">
        <h2 className="section-title">Players</h2>
        <button className="btn btn-primary" onClick={openNew}>+ Add Player</button>
      </div>

      <div className="mb-4">
        <input className="form-control" placeholder="Search players..." value={search}
          onChange={e => setSearch(e.target.value)} style={{ maxWidth: 300 }} />
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Name</th><th>Role</th><th>Added</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No players yet</td></tr>
              ) : filtered.map((p, i) => (
                <tr key={p.id}>
                  <td className="text-muted">{i + 1}</td>
                  <td className="highlight">{p.name}</td>
                  <td><span className="badge" style={{ background: `${roleColor[p.role]}22`, color: roleColor[p.role], border: `1px solid ${roleColor[p.role]}44` }}>{p.role}</span></td>
                  <td className="text-muted">{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-sm btn-secondary" onClick={() => openEdit(p)}>Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Edit Player' : 'Add Player'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Player Name</label>
                <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-control" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  {ROLES.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" onClick={handleSubmit}>Save</button>
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
