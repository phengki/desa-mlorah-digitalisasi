import React, { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from './AppState';

export default function AdminLoginPage() {
  const go = useNavigate();
  const { users, loginSimulatedGoogle } = useAppState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    if (email.toLowerCase() === 'admin@mlorah.desa' && password === 'admin123') {
      localStorage.setItem('desa-admin-session', 'true');
      localStorage.setItem('desa-admin-role', 'superadmin');
      loginSimulatedGoogle('admin@mlorah.desa', 'Superadmin Desa Mlorah');
      go('/admin');
      return;
    }

    const matchedUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (matchedUser) {
      if (matchedUser.role === 'admin' || matchedUser.role === 'superadmin') {
        loginSimulatedGoogle(matchedUser.email, matchedUser.name, matchedUser.photo);
        localStorage.setItem('desa-admin-session', 'true');
        localStorage.setItem('desa-admin-role', matchedUser.role);
        go('/admin');
      } else {
        setError('Akun ini ber-role Warga dan tidak memiliki akses ke Dashboard Admin.');
      }
    } else {
      setError('Email atau password tidak sesuai.');
    }
  }

  return (
    <main className="admin-login">
      <section className="admin-login-card">
        <div className="login-logo">M</div>
        <small>DESA MLORAH</small>
        <h1>Masuk Admin</h1>
        <p>Kelola layanan dan informasi Desa Mlorah.</p>
        <form onSubmit={submit}>
          <label>
            <span>Email</span>
            <div>
              <Mail size={17} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mlorah.desa atau email admin"
                required
              />
            </div>
          </label>
          <label>
            <span>Password</span>
            <div>
              <LockKeyhole size={17} />
              <input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                required
              />
              <button type="button" onClick={() => setShow(!show)}>
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>
          {error && <p className="login-error">{error}</p>}
          <button className="login-submit">Login ke Dashboard</button>
        </form>
        <span className="login-hint">Prototype: admin@mlorah.desa · admin123</span>
      </section>
    </main>
  );
}
