import React, { useEffect, useState } from 'react';
import api from '../utils/api';

export default function News() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/news').then(r => setNews(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="container page">
      <div className="page-header">
        <h1 className="page-title">Cricket News</h1>
        <p className="page-subtitle">Latest updates from the cricket world</p>
      </div>

      {loading && <div className="empty-state"><p>Loading news...</p></div>}

      {!loading && news.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📰</div>
          <p>No news yet</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {news.map(n => (
          <div key={n.id} className="card" style={{ borderLeft: '3px solid var(--accent)' }}>
            {n.match_title && (
              <span className="badge badge-live" style={{ marginBottom: 10, display: 'inline-block' }}>
                🏏 {n.match_title}
              </span>
            )}
            <h3 style={{ fontSize: 20, marginBottom: 10, lineHeight: 1.3 }}>{n.title}</h3>
            <p style={{ color: 'var(--muted)', lineHeight: 1.7 }}>{n.content}</p>
            <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 14 }}>
              📅 {new Date(n.created_at).toLocaleString('en-IN')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
