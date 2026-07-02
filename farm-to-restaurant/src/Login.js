import React, { useState } from 'react';
import API from './api';
import './Auth.css';

export default function Login({ onLogin, onShowRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/login', { email, password });
      onLogin(res.data.user, res.data.token);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="auth-bg">
      <div className="auth-card">
        <h2 className="auth-title">Login</h2>
        {error && <p className="auth-error">{error}</p>}
        <form onSubmit={handleSubmit} className="auth-form">
          <input
            placeholder="Email" value={email}
            onChange={e => setEmail(e.target.value)} required
          />
          <input
            placeholder="Password" type="password"
            value={password}
            onChange={e => setPassword(e.target.value)} required
          />
          <button type="submit">Login</button>
        </form>
        <div className="auth-footer">
          <span>Don't have an account?</span>
          <button className="secondary-btn" onClick={onShowRegister}>Register</button>
        </div>
      </div>
    </div>
  );
}
