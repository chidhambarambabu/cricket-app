import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { newsAPI } from '../utils/api';

export default function NewsPage() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    newsAPI.getAll().then(r => setNews(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="container page">
      <div className="section-header mb-6">
        <h2 className="section-title">Cricket News</h2>
      </div>
      {loading ? <div className="loading-center"><div className="spinner"></div></div> :
        news.length === 0 ? (
          <div className="empty-state"><div style={{ fontSize: 48 }}>📰</div><h3>No news yet</h3></div>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {news.map(n => (
              <div key={n.id} className="card" style={{ borderLeft: '3px solid var(--accent-green)' }}>
                <div className="flex items-center justify-between mb-2">
                  <h3 style={{ fontFamily: 'Rajdhani', fontSize: 20 }}>{n.title}</h3>
                  <span className="text-xs text-muted">{new Date(n.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
                </div>
                {n.match_title && (
                  <p className="text-xs text-muted mb-2">🏏 {n.match_title}</p>
                )}
                <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.8 }}>{n.content}</p>
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
}
