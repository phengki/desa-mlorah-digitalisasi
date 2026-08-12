import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from './AppState';
import { UserCheck, ChevronLeft } from 'lucide-react';
import { supabase } from './lib/supabase';

const DUSUN_LIST = ['Mlorah', 'Ngrandu', 'Sugihan', 'Tugu', 'Sugihwaras'];
const RT_LIST = ['001', '002', '003', '004', '005', '006', '007', '008', '009', '010'];
const RW_LIST = ['001', '002', '003', '004', '005'];

export default function CompleteProfilePage() {
  const go = useNavigate();
  const { currentUser, completeWargaProfile, updatePassword, authLoading } = useAppState();

  const [form, setForm] = useState({
    name: '',
    username: '',
    password: '',
    birthDate: '',
    dusun: 'Mlorah',
    rt: '001',
    rw: '001',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Isi nama awal dari currentUser (diambil dari Google OAuth)
  useEffect(() => {
    if (currentUser) {
      setForm(prev => ({
        ...prev,
        name: currentUser.name || prev.name,
        username: currentUser.username || prev.username,
      }));
    }
  }, [currentUser]);

  // Jika sudah lengkap, redirect berdasarkan role
  useEffect(() => {
    if (!authLoading && currentUser?.isProfileComplete) {
      if (currentUser.role === 'admin' || currentUser.role === 'superadmin') {
        go('/admin', { replace: true });
      } else {
        go('/', { replace: true });
      }
    }
  }, [currentUser, authLoading, go]);

  // Jika belum login sama sekali, redirect ke /login
  useEffect(() => {
    if (!authLoading && !currentUser) {
      go('/login', { replace: true });
    }
  }, [currentUser, authLoading, go]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.username || !form.birthDate || !form.dusun) {
      setError('Mohon lengkapi seluruh data profil Anda (termasuk username).');
      return;
    }

    const cleanUsername = form.username.toLowerCase().trim();

    setSaving(true);
    setError('');
    try {
      // Cek keunikan username
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', cleanUsername)
        .neq('id', currentUser.id)
        .maybeSingle();

      if (existingUser) {
        setError('Username sudah digunakan oleh pengguna lain. Silakan pilih username lain.');
        setSaving(false);
        return;
      }

      // Jika password diisi, set password via Supabase Auth
      if (form.password) {
        if (form.password.length < 6) {
          setError('Password minimal 6 karakter.');
          setSaving(false);
          return;
        }
        await updatePassword(form.password);
      }

      const updatedUser = await completeWargaProfile({ ...form, username: cleanUsername });
      
      if (updatedUser?.role === 'admin' || updatedUser?.role === 'superadmin' || currentUser?.role === 'admin' || currentUser?.role === 'superadmin') {
        go('/admin', { replace: true });
      } else {
        go('/', { replace: true });
      }
    } catch (err) {
      console.error('CompleteProfilePage error:', err);
      setError('Gagal menyimpan profil. ' + (err.message || 'Coba lagi.'));
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <main className="screen profile-complete-screen">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#78867e' }}>
          Memuat sesi...
        </div>
      </main>
    );
  }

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
        <p>Lengkapi data kependudukan singkat & atur username Anda untuk kemudahan pengajuan layanan surat dan e-Pasar Desa Mlorah.</p>

        {error && (
          <p style={{ color: '#e53e3e', fontSize: '13px', textAlign: 'center', margin: '8px 0', padding: '8px 12px', background: '#fff5f5', borderRadius: '8px' }}>
            {error}
          </p>
        )}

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
            <span>Username * (Unik)</span>
            <input
              type="text"
              required
              placeholder="Contoh: ferdinur"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
          </label>

          <label className="form-field">
            <span>Password Akun (Opsional)</span>
            <input
              type="password"
              placeholder="Minimal 6 karakter (opsional)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <small style={{ color: '#78867e', fontSize: '11px' }}>Atur password jika Anda ingin bisa login dengan username & password selain Google.</small>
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
              {DUSUN_LIST.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>

          <div className="form-row-two">
            <label className="form-field">
              <span>RT *</span>
              <select
                value={form.rt}
                onChange={(e) => setForm({ ...form, rt: e.target.value })}
              >
                {RT_LIST.map(r => <option key={r} value={r}>RT {r}</option>)}
              </select>
            </label>

            <label className="form-field">
              <span>RW *</span>
              <select
                value={form.rw}
                onChange={(e) => setForm({ ...form, rw: e.target.value })}
              >
                {RW_LIST.map(w => <option key={w} value={w}>RW {w}</option>)}
              </select>
            </label>
          </div>

          <button type="submit" className="btn-save-complete-profile" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Profil & Lanjutkan'}
          </button>
        </form>
      </div>
    </main>
  );
}
