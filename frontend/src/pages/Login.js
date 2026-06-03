import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = (role) => {
    login(role);
    navigate('/matches');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div style={{ textAlign: 'center', maxWidth: 420, width: '100%', padding: 40 }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>🏏</div>
        <h1 style={{ fontSize: 52, marginBottom: 8, color: 'var(--accent)', fontFamily: "'Bebas Neue', sans-serif", letterSpacing: 3 }}>CRICKETLIVE</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 40, fontSize: 15 }}>Real-time cricket scores & match management</p>

        <div className="card" style={{ textAlign: 'left' }}>
          <h3 style={{ marginBottom: 20, fontSize: 20, textAlign: 'center' }}>Select Role to Continue</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '16px', fontSize: 16, justifyContent: 'center' }}
              onClick={() => handleLogin('user')}
            >
              👤 &nbsp; Continue as User
            </button>
            <button
              className="btn btn-warning"
              style={{ width: '100%', padding: '16px', fontSize: 16, justifyContent: 'center' }}
              onClick={() => handleLogin('admin')}
            >
              ⚙️ &nbsp; Continue as Admin
            </button>
          </div>

          <p style={{ color: 'var(--muted)', fontSize: 12, textAlign: 'center', marginTop: 16 }}>
            No authentication required – demo mode
          </p>
        </div>
      </div>
    </div>
  );
}
