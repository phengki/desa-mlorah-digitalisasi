import React, { useState } from 'react';
import { useAppState } from './AppState';
import { useNavigate } from 'react-router-dom';

export default function GoogleLoginModal({ isOpen, onClose, onSuccess }) {
  const { loginSimulatedGoogle } = useAppState();
  const go = useNavigate();
  const [selectedAcc, setSelectedAcc] = useState(null);
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');

  if (!isOpen) return null;

  const sampleGoogleAccounts = [
    { name: 'Budi Santoso', email: 'budi.santoso99@gmail.com', photo: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80' },
    { name: 'Siti Rahmawati', email: 'siti.rahma@gmail.com', photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80' },
    { name: 'Jatmiko Mlorah', email: 'jatmiko.mlorah@gmail.com', photo: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=120&q=80' },
  ];

  const handleSelectAccount = (acc) => {
    const user = loginSimulatedGoogle(acc.email, acc.name, acc.photo);
    onClose();
    if (!user.isProfileComplete) {
      go('/lengkapi-profil');
    } else if (user.role === 'admin' || user.role === 'superadmin') {
      localStorage.setItem('desa-admin-session', 'true');
      localStorage.setItem('desa-admin-role', user.role);
      go('/admin');
    } else if (onSuccess) {
      onSuccess();
    }
  };

  const handleCustomLogin = (e) => {
    e.preventDefault();
    if (!customEmail || !customName) return;
    const user = loginSimulatedGoogle(customEmail, customName, '');
    onClose();
    if (!user.isProfileComplete) {
      go('/lengkapi-profil');
    } else if (user.role === 'admin' || user.role === 'superadmin') {
      localStorage.setItem('desa-admin-session', 'true');
      localStorage.setItem('desa-admin-role', user.role);
      go('/admin');
    } else if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <div className="modal-overlay-google" onClick={onClose}>
      <div className="modal-card-google" onClick={(e) => e.stopPropagation()}>
        <div className="google-modal-header">
          <svg className="google-icon" viewBox="0 0 24 24" width="24" height="24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          <div>
            <h3>Login dengan Google (Demo)</h3>
            <p>Pilih akun Google untuk masuk ke Desa Mlorah Digitalisasi</p>
          </div>
        </div>

        <div className="google-acc-list">
          {sampleGoogleAccounts.map((acc) => (
            <button key={acc.email} className="google-acc-item" onClick={() => handleSelectAccount(acc)}>
              <img src={acc.photo} alt={acc.name} className="google-avatar" />
              <div>
                <strong>{acc.name}</strong>
                <small>{acc.email}</small>
              </div>
            </button>
          ))}
        </div>

        <div className="google-divider"><span>atau gunakan email lain</span></div>

        <form onSubmit={handleCustomLogin} className="google-custom-form">
          <input
            type="text"
            placeholder="Nama Lengkap"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="nama@gmail.com"
            value={customEmail}
            onChange={(e) => setCustomEmail(e.target.value)}
            required
          />
          <button type="submit" className="btn-google-simulated">
            Masuk dengan Google Demo
          </button>
        </form>

        <button className="google-close-btn" onClick={onClose}>Batal</button>
      </div>
    </div>
  );
}
