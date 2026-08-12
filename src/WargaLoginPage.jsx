import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, LockKeyhole, User } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppState } from './AppState';

export default function WargaLoginPage() {
  const go = useNavigate();
  const location = useLocation();
  const { currentUser, loginWithUsernamePassword, loginWithGoogle } = useAppState();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Tampilkan pesan jika warga diarahkan ke sini setelah mencoba login admin
  const isDenied = new URLSearchParams(location.search).get('denied') === '1';

  // Auto redirect jika sudah login
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'admin' || currentUser.role === 'superadmin') {
        go('/admin', { replace: true });
      } else if (currentUser.isProfileComplete) {
        go('/', { replace: true });
      }
    }
  }, [currentUser, go]);

  // Google login dari halaman warga — pass '/' sebagai intent
  const handleGoogleLogin = () => {
    loginWithGoogle('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await loginWithUsernamePassword(username, password);
      // Sesi login memicu fetchAndSetProfile di AppState
      // Auto-redirect ditangani oleh useEffect di atas
    } catch (err) {
      setError(err.message || 'Username atau password salah.');
      setLoading(false);
    }
  };

  return (
    <main className="admin-login">
      <section className="admin-login-card">
        <div className="login-logo">M</div>
        <small>DESA MLORAH</small>
        <h1>Masuk ke Desa Mlorah</h1>
        <p>Gunakan akun Anda untuk mengakses layanan Desa Mlorah.</p>

        {isDenied && (
          <p style={{
            background: '#fff5f5',
            border: '1px solid #fed7d7',
            color: '#c53030',
            borderRadius: '8px',
            padding: '10px 12px',
            fontSize: '13px',
            marginBottom: '12px',
            textAlign: 'center',
          }}>
            Akun Google Anda tidak memiliki akses admin. Silakan login sebagai warga.
          </p>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            width: '100%',
            padding: '12px',
            borderRadius: '10px',
            border: '1px solid #d1d5db',
            background: '#ffffff',
            color: '#374151',
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
            marginBottom: '16px',
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
          }}
        >
          <svg viewBox="0 0 24 24" width="18" height="18">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          Masuk dengan Google
        </button>

        <div style={{ display: 'flex', alignItems: 'center', margin: '12px 0 18px', color: '#9ca3af', fontSize: '12px' }}>
          <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }} />
          <span style={{ padding: '0 8px' }}>atau login username</span>
          <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }} />
        </div>

        <form onSubmit={handleSubmit}>
          <label>
            <span>Username atau Email</span>
            <div>
              <User size={17} />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username Anda"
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
                placeholder="Masukkan password Anda"
                required
              />
              <button type="button" onClick={() => setShow(!show)}>
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>
          {error && <p className="login-error">{error}</p>}
          <button className="login-submit" disabled={loading}>
            {loading ? 'Memeriksa akun...' : 'Masuk Akun'}
          </button>
        </form>
        <span className="login-hint">Warga Desa Mlorah dapat masuk menggunakan akun Google atau Username terdaftar.</span>
      </section>
    </main>
  );
}
