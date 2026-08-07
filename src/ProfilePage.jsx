import React, { useState } from 'react';
import { ChevronLeft, Edit3, LogIn, UserCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from './AppState';
import GoogleLoginModal from './GoogleLoginModal';

export default function ProfilePage() {
  const go = useNavigate();
  const { profile, currentUser, logoutUser } = useAppState();
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  const displayUser = currentUser || profile;
  const initials = (displayUser.name || 'Warga')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="screen simple-screen">
      <Top title="Profil Warga" go={go} />
      
      <section className="profile-hero">
        {displayUser.photo ? (
          <img src={displayUser.photo} alt={displayUser.name} className="avatar big" style={{ objectFit: 'cover' }} />
        ) : (
          <div className="avatar big">{initials}</div>
        )}
        <h1>{displayUser.name || 'Warga Desa'}</h1>
        <p>{displayUser.dusun || 'Desa Mlorah'} {displayUser.rt ? `· RT ${displayUser.rt}/RW ${displayUser.rw}` : ''}</p>
        
        <div className="profile-btn-group">
          <Link to="/profil/edit" className="profile-edit">
            <Edit3 size={15} /> Edit Profil
          </Link>
          <button className="btn-google-login-trigger" onClick={() => setShowGoogleModal(true)}>
            <LogIn size={15} /> Ganti / Login Google
          </button>
        </div>
      </section>

      {currentUser && !currentUser.isProfileComplete && (
        <div className="complete-profile-alert" onClick={() => go('/lengkapi-profil')}>
          <UserCheck size={20} />
          <div>
            <strong>Profil Anda Belum Lengkap</strong>
            <p>Klik di sini untuk melengkapi Tanggal Lahir, Dusun, RT & RW.</p>
          </div>
        </div>
      )}

      <h2 className="group-title">Data Terverifikasi</h2>
      <div className="data-card">
        <Row t="Nama Lengkap" v={displayUser.name} />
        <Row t="Email Google" v={displayUser.email} />
        <Row t="Tanggal Lahir" v={displayUser.birthDate || '-'} />
        <Row t="Dusun" v={displayUser.dusun || 'Dusun Mlorah'} />
        <Row t="RT / RW" v={displayUser.rt ? `RT ${displayUser.rt} / RW ${displayUser.rw}` : '-'} />
        <Row t="Nomor WhatsApp" v={displayUser.whatsapp || '-'} />
      </div>

      <GoogleLoginModal
        isOpen={showGoogleModal}
        onClose={() => setShowGoogleModal(false)}
        onSuccess={() => setShowGoogleModal(false)}
      />
    </main>
  );
}

function Top({ title, go }) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={() => go(-1)}><ChevronLeft size={22} /></button>
      <div className="top-title">{title}</div>
      <span className="detail-header-space" />
    </header>
  );
}

function Row({ t, v }) {
  return (
    <div className="data-row">
      <small>{t}</small>
      <strong>{v || '-'}</strong>
    </div>
  );
}

