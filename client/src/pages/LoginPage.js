import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = (role) => {
    login(role);
    navigate(role === 'admin' ? '/admin' : '/');
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at top, #0d1f35 0%, var(--bg-primary) 60%)',
      padding: 20,
    }}>
      <div style={{ textAlign: 'center', maxWidth: 420, width: '100%' }}>
        <div style={{ fontSize: 64, marginBottom: 12 }}>🏏</div>
        <h1 className="display-font" style={{ fontSize: 52, color: 'var(--accent-green)', marginBottom: 4 }}>CricketLive</h1>
        <p className="text-muted" style={{ marginBottom: 40, fontSize: 15 }}>Real-time cricket scores & match management</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button className="btn btn-primary w-full" style={{ justifyContent: 'center', padding: '14px 20px', fontSize: 16 }}
            onClick={() => handleLogin('admin')}>
            🔐 &nbsp; Enter as Admin
          </button>
          <button className="btn btn-secondary w-full" style={{ justifyContent: 'center', padding: '14px 20px', fontSize: 16 }}
            onClick={() => handleLogin('user')}>
            👤 &nbsp; Enter as Viewer
          </button>
        </div>

        <p className="text-xs text-muted" style={{ marginTop: 32 }}>
          Admin can manage matches, players & live scoring.<br />
          Viewers can follow live scores, scorecards & news.
        </p>
      </div>
    </div>
  );
}
