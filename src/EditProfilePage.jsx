import React, { useState } from 'react';
import { ChevronLeft, ImagePlus, Loader2, Lock, Trash2, KeyRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from './AppState';
import { uploadProfileImage, validateImageFile } from './lib/storage';
import { supabase } from './lib/supabase';

export default function EditProfilePage() {
  const go = useNavigate();
  const { profile, setProfile, updateUserProfile, updatePassword, deleteAccount, currentUser } = useAppState();
  const [form, setForm] = useState(profile);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(profile.photo || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');
  const [passUpdating, setPassUpdating] = useState(false);

  // Delete account modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const field = (label, key, type = 'text', required = false) => (
    <label className="form-field">
      <span>{label}</span>
      <input
        type={type}
        required={required}
        value={form[key] || ''}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
        disabled={uploading}
      />
    </label>
  );

  const handleFileChange = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      validateImageFile(file, 2);
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    } catch (err) {
      setError(err.message);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaved(false);

    const userId = currentUser?.id;
    if (!userId || userId === 'guest') {
      setError('User tidak terautentikasi.');
      return;
    }

    setUploading(true);

    try {
      // Cek keunikan username jika diubah
      if (form.username && form.username.toLowerCase().trim() !== (profile.username || '').toLowerCase()) {
        const cleanUsername = form.username.toLowerCase().trim();
        const { data: existingUser } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', cleanUsername)
          .neq('id', userId)
          .maybeSingle();

        if (existingUser) {
          setError('Username sudah digunakan oleh pengguna lain. Silakan pilih username lain.');
          setUploading(false);
          return;
        }
      }

      let finalPhotoUrl = form.photo || '';

      if (selectedFile) {
        const uploadResult = await uploadProfileImage(selectedFile, userId);
        finalPhotoUrl = uploadResult.publicUrl;
      }

      const updatedForm = { ...form, photo: finalPhotoUrl };

      await updateUserProfile(updatedForm);
      setProfile(updatedForm);
      setSaved(true);
    } catch (err) {
      console.error('Error updating profile photo:', err);
      setError(err.message || 'Gagal menyimpan perubahan profil.');
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassMsg('');
    setPassError('');

    if (!newPassword || newPassword.length < 6) {
      setPassError('Password baru minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError('Konfirmasi password tidak cocok.');
      return;
    }

    setPassUpdating(true);
    try {
      await updatePassword(newPassword);
      setPassMsg('Password berhasil diperbarui!');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPassError(err.message || 'Gagal memperbarui password.');
    } finally {
      setPassUpdating(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      go('/', { replace: true });
    } catch (err) {
      alert('Gagal menghapus akun: ' + (err.message || 'Coba lagi.'));
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <main className="screen form-screen">
      <header className="topbar">
        <button className="icon-btn" onClick={() => go(-1)}>
          <ChevronLeft size={22} />
        </button>
        <div className="top-title">Pengaturan Profil & Akun</div>
        <span className="detail-header-space" />
      </header>
      <form className="service-form" onSubmit={handleSubmit}>
        <label className="upload-field">
          <span>Foto profil</span>
          {previewUrl ? (
            <div style={{ position: 'relative', overflow: 'hidden', padding: 0 }}>
              <img
                src={previewUrl}
                alt="Preview Avatar"
                style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '12px' }}
              />
            </div>
          ) : (
            <div>
              <ImagePlus size={24} />
              <p>
                Tambahkan foto profil<br />
                <small>JPG, PNG, WEBP · Maks. 2 MB</small>
              </p>
            </div>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>

        {error && <p className="login-error" style={{ margin: '4px 0 12px', color: '#dc2626', fontSize: '13px' }}>{error}</p>}

        {field('Nama lengkap', 'name', 'text', true)}
        {field('Username (Unik)', 'username', 'text', false)}
        {field('NIK', 'nik')}
        {field('Alamat', 'address')}
        {field('Dusun', 'dusun')}
        {field('Nomor WhatsApp', 'whatsapp', 'tel')}

        <button className="submit-service" disabled={uploading}>
          {uploading ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Loader2 className="animate-spin" size={18} /> Mengunggah foto...
            </span>
          ) : saved ? (
            'Perubahan tersimpan'
          ) : (
            'Simpan Perubahan Profil'
          )}
        </button>
      </form>

      {/* Bagian Ubah Password */}
      <section style={{ marginTop: '24px', background: '#ffffff', padding: '16px', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#111827', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <KeyRound size={18} color="#00a959" /> Ubah Password Akun
        </h3>

        {passMsg && <p style={{ color: '#16a34a', fontSize: '13px', marginBottom: '8px' }}>{passMsg}</p>}
        {passError && <p style={{ color: '#dc2626', fontSize: '13px', marginBottom: '8px' }}>{passError}</p>}

        <form onSubmit={handlePasswordChange}>
          <label className="form-field" style={{ marginBottom: '10px' }}>
            <span>Password Baru</span>
            <input
              type="password"
              placeholder="Minimal 6 karakter"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
            />
          </label>
          <label className="form-field" style={{ marginBottom: '12px' }}>
            <span>Konfirmasi Password Baru</span>
            <input
              type="password"
              placeholder="Ulangi password baru"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
            />
          </label>
          <button
            type="submit"
            disabled={passUpdating || !newPassword}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              border: 'none',
              background: '#00a959',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              opacity: (!newPassword || passUpdating) ? 0.6 : 1
            }}
          >
            {passUpdating ? 'Memperbarui...' : 'Perbarui Password'}
          </button>
        </form>
      </section>

      {/* Bagian Hapus Akun */}
      <section style={{ marginTop: '24px', marginBottom: '40px', background: '#fff5f5', padding: '16px', borderRadius: '12px', border: '1px solid #fed7d7' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#9b2c2c', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Trash2 size={18} color="#e53e3e" /> Hapus Akun
        </h3>
        <p style={{ fontSize: '12px', color: '#742a2a', marginBottom: '12px', lineHeight: '1.5' }}>
          Menghapus akun Anda akan menghapus data profil dari database Desa Mlorah secara permanen dan tidak dapat dipulihkan.
        </p>
        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          style={{
            width: '100%',
            padding: '10px',
            borderRadius: '8px',
            border: '1px solid #feb2b2',
            background: '#ffffff',
            color: '#e53e3e',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          Hapus Akun Saya
        </button>
      </section>

      {/* Confirmation Modal Hapus Akun */}
      {showDeleteModal && (
        <div className="modal-overlay-google" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-card-google" onClick={e => e.stopPropagation()} style={{ maxWidth: '360px', textAlign: 'center' }}>
            <h3 style={{ color: '#9b2c2c', fontSize: '17px', marginBottom: '8px' }}>Konfirmasi Hapus Akun</h3>
            <p style={{ fontSize: '13px', color: '#4a5568', marginBottom: '20px', lineHeight: '1.5' }}>
              Apakah Anda yakin ingin menghapus akun Anda? Seluruh data profil kependudukan Anda di aplikasi akan dihapus dan Anda akan keluar dari sesi.
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#e53e3e', color: '#ffffff', fontWeight: 600, cursor: 'pointer' }}
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus Akun'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
