import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { matchesAPI } from '../../utils/api';

export default function AdminMatches() {
  const [matches, setMatches] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', total_overs: 20, location: '', ground: '', match_date: '' });

  const load = () => matchesAPI.getAll().then(r => setMatches(r.data));
  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!form.match_date) return toast.error('Date required');
    try {
      await matchesAPI.create(form);
      toast.success('Match created!');
      setShowModal(false); setForm({ title: '', total_overs: 20, location: '', ground: '', match_date: '' });
      load();
    } catch { toast.error('Failed to create'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this match? All data will be lost.')) return;
    await matchesAPI.delete(id); toast.success('Deleted'); load();
  };

  const handleStatus = async (id, status) => {
    await matchesAPI.updateStatus(id, { status }); toast.success(`Status → ${status}`); load();
  };

  return (
    <div className="container page">
      <div className="section-header mb-6">
        <h2 className="section-title">Matches</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Match</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {matches.length === 0 && <div className="empty-state"><p>No matches yet</p></div>}
        {matches.map(m => (
          <div key={m.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div className="flex items-center gap-2">
                <span className={`badge ${m.status === 'live' ? 'badge-live' : m.status === 'completed' ? 'badge-completed' : 'badge-upcoming'}`}>{m.status}</span>
                <span style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 16 }}>{m.title || 'Match'}</span>
              </div>
              <div className="text-xs text-muted mt-1">
                📍 {m.location} · 🏟️ {m.ground} · {m.total_overs} ov · {new Date(m.match_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
              </div>
            </div>
            <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
              <Link to={`/admin/matches/${m.id}/setup`} className="btn btn-sm btn-secondary">Setup Teams</Link>
              {m.status !== 'completed' && (
                <Link to={`/admin/matches/${m.id}/scoring`} className="btn btn-sm btn-primary">⚡ Score</Link>
              )}
              {m.status === 'upcoming' && (
                <button className="btn btn-sm btn-secondary" onClick={() => handleStatus(m.id, 'live')}>▶ Go Live</button>
              )}
              {m.status === 'live' && (
                <button className="btn btn-sm btn-secondary" onClick={() => handleStatus(m.id, 'completed')}>✓ End Match</button>
              )}
              <button className="btn btn-sm btn-danger" onClick={() => handleDelete(m.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Match</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Match Title</label>
                <input className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. India vs Australia T20" />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Overs</label>
                  <input type="number" className="form-control" value={form.total_overs} onChange={e => setForm({ ...form, total_overs: +e.target.value })} min="1" max="50" />
                </div>
                <div className="form-group">
                  <label className="form-label">Date & Time</label>
                  <input type="datetime-local" className="form-control" value={form.match_date} onChange={e => setForm({ ...form, match_date: e.target.value })} />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input className="form-control" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="City" />
                </div>
                <div className="form-group">
                  <label className="form-label">Ground</label>
                  <input className="form-control" value={form.ground} onChange={e => setForm({ ...form, ground: e.target.value })} placeholder="Stadium name" />
                </div>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" onClick={handleCreate}>Create</button>
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
