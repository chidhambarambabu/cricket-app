import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { newsAPI, matchesAPI } from '../../utils/api';

export default function AdminNews() {
  const [news, setNews] = useState([]);
  const [matches, setMatches] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', match_id: '' });

  const load = () => {
    newsAPI.getAll().then(r => setNews(r.data));
    matchesAPI.getAll().then(r => setMatches(r.data));
  };
  useEffect(() => { load(); }, []);

  const handleSubmit = async () => {
    if (!form.title || !form.content) return toast.error('Title and content required');
    try {
      if (editing) {
        await newsAPI.update(editing.id, form);
        toast.success('Updated');
      } else {
        await newsAPI.create(form);
        toast.success('News posted!');
      }
      setShowModal(false); setEditing(null); setForm({ title: '', content: '', match_id: '' }); load();
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete?')) return;
    await newsAPI.delete(id); toast.success('Deleted'); load();
  };

  const openEdit = (n) => { setEditing(n); setForm({ title: n.title, content: n.content, match_id: n.match_id || '' }); setShowModal(true); };

  return (
    <div className="container page">
      <div className="section-header mb-6">
        <h2 className="section-title">News Management</h2>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ title: '', content: '', match_id: '' }); setShowModal(true); }}>+ Post News</button>
      </div>

      {news.length === 0 && <div className="empty-state"><p>No news yet</p></div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {news.map(n => (
          <div key={n.id} className="card">
            <div className="flex items-center justify-between mb-2">
              <h4 style={{ fontFamily: 'Rajdhani', fontSize: 18 }}>{n.title}</h4>
              <div className="flex gap-2">
                <button className="btn btn-sm btn-secondary" onClick={() => openEdit(n)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(n.id)}>Delete</button>
              </div>
            </div>
            {n.match_title && <p className="text-xs text-muted mb-1">🏏 {n.match_title}</p>}
            <p className="text-sm text-muted" style={{ lineHeight: 1.7 }}>{n.content.slice(0, 200)}{n.content.length > 200 ? '...' : ''}</p>
            <p className="text-xs text-muted mt-2">{new Date(n.created_at).toLocaleString('en-IN')}</p>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Edit News' : 'Post News'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="News headline" />
              </div>
              <div className="form-group">
                <label className="form-label">Content</label>
                <textarea className="form-control" rows={5} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Write the news content..." />
              </div>
              <div className="form-group">
                <label className="form-label">Related Match (optional)</label>
                <select className="form-control" value={form.match_id} onChange={e => setForm({ ...form, match_id: e.target.value })}>
                  <option value="">General news</option>
                  {matches.map(m => <option key={m.id} value={m.id}>{m.title || 'Untitled match'}</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" onClick={handleSubmit}>Publish</button>
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
