import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from './AppState';
import { UserCheck, ChevronLeft } from 'lucide-react';

export default function CompleteProfilePage() {
  const go = useNavigate();
  const { currentUser, completeWargaProfile } = useAppState();

  const [form, setForm] = useState({
    name: currentUser?.name || '',
    birthDate: currentUser?.birthDate || '',
    dusun: currentUser?.dusun || 'Mlorah',
    rt: currentUser?.rt || '001',
    rw: currentUser?.rw || '001',
  });

  useEffect(() => {
    if (currentUser?.isProfileComplete) {
      // If profile is already complete, redirect to home
      go('/', { replace: true });
    }
  }, [currentUser, go]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.birthDate || !form.dusun) {
      alert('Mohon lengkapi seluruh data profil Anda.');
      return;
    }
    completeWargaProfile(form);
    alert('Profil Anda berhasil dilengkapi! Selamat datang di Desa Mlorah Digitalisasi.');
    go('/', { replace: true });
  };

  return (
    <main className="screen profile-complete-screen">
      <header className="topbar">
        <button className="icon-btn" onClick={() => go(-1)}><ChevronLeft size={22} /></button>
        <div className="top-title">Lengkapi Profil Warga</div>
        <span className="detail-header-space" />
      </header>

      <div className="profile-complete-card">
        <div className="complete-icon-badge">
          <UserCheck size={32} color="#00a959" />
        </div>
        <h2>Lengkapi Profil Anda</h2>
        <p>Lengkapi data kependudukan singkat Anda untuk kemudahan pengajuan layanan surat dan e-Pasar Desa Mlorah.</p>

        <form onSubmit={handleSubmit} className="complete-form">
          <label className="form-field">
            <span>Nama Lengkap *</span>
            <input
              type="text"
              required
              placeholder="Sesuai nama KTP"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label className="form-field">
            <span>Tanggal Lahir *</span>
            <input
              type="date"
              required
              value={form.birthDate}
              onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
            />
          </label>

          <label className="form-field">
            <span>Dusun *</span>
            <select
              value={form.dusun}
              onChange={(e) => setForm({ ...form, dusun: e.target.value })}
            >
              <option value="Mlorah">Mlorah</option>
              <option value="Ngrandu">Ngrandu</option>
              <option value="Sugihan">Sugihan</option>
              <option value="Tugu">Tugu</option>
              <option value="Sugihwaras">Sugihwaras</option>
            </select>
          </label>

          <div className="form-row-two">
            <label className="form-field">
              <span>RT *</span>
              <select
                value={form.rt}
                onChange={(e) => setForm({ ...form, rt: e.target.value })}
              >
                {['001', '002', '003', '004', '005', '006', '007', '008', '009', '010'].map((r) => (
                  <option key={r} value={r}>RT {r}</option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>RW *</span>
              <select
                value={form.rw}
                onChange={(e) => setForm({ ...form, rw: e.target.value })}
              >
                {['001', '002', '003', '004', '005'].map((w) => (
                  <option key={w} value={w}>RW {w}</option>
                ))}
              </select>
            </label>
          </div>

          <button type="submit" className="btn-save-complete-profile">
            Simpan Profil & Lanjutkan
          </button>
        </form>
      </div>
    </main>
  );
}
