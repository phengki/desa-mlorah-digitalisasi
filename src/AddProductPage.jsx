import React, { useState } from 'react';
import { ChevronLeft, ImagePlus, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from './AppState';
import { uploadProductImage, validateImageFile, deleteMediaFromR2 } from './lib/storage';

const empty = { name: '', category: '', price: '', description: '', place: '', whatsapp: '' };

export default function AddProductPage() {
  const go = useNavigate();
  const { addProduct, checkProductLimit, currentUser } = useAppState();
  const [form, setForm] = useState(empty);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const handleFileChange = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      validateImageFile(file, 5);
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    } catch (err) {
      setError(err.message);
      e.target.value = '';
    }
  };

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!currentUser || currentUser.id === 'guest') {
      setError('Anda harus login terlebih dahulu untuk menjual produk.');
      return;
    }

    const amount = Number(form.price.replace(/[^0-9]/g, ''));
    if (!amount) {
      setError('Harga produk tidak valid.');
      return;
    }

    setUploading(true);

    let imageUrl = 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85';
    let uploadedImagePath = ''; // disimpan untuk cleanup jika insert gagal

    try {
      // STEP 1: Periksa limit produk via RPC SEBELUM upload gambar apapun
      // checkProductLimit() memanggil Supabase RPC dengan auth.uid() internal
      // Admin otomatis lolos (bypass di AppState)
      const canAdd = await checkProductLimit();
      if (!canAdd) {
        throw new Error('Anda sudah memiliki 3 produk yang menunggu verifikasi admin.');
      }

      // STEP 2: Upload gambar produk (hanya setelah limit check lolos)
      if (selectedFile) {
        const productId = `prod-${Date.now()}`;
        const uploadResult = await uploadProductImage(selectedFile, currentUser.id, productId);
        imageUrl = uploadResult.publicUrl;
        uploadedImagePath = uploadResult.path; // simpan path untuk cleanup
      }

      // STEP 3: Simpan produk ke database
      // addProduct juga melakukan RPC check internal sebagai defense-in-depth
      await addProduct({
        name: form.name,
        category: form.category,
        price: `Rp${amount.toLocaleString('id-ID')}`,
        amount,
        description: form.description,
        place: form.place,
        whatsapp: form.whatsapp,
        rating: '5.0',
        seller: currentUser.name || 'UMKM Rasa Mlorah',
        status: 'Menunggu',
        adminNote: '',
        image: imageUrl,
      });

      setDone(true);
      setForm(empty);
      setSelectedFile(null);
      setPreviewUrl('');
    } catch (err) {
      // CLEANUP: Jika gambar sudah terupload tapi insert gagal — hapus agar tidak meninggalkan sampah di R2
      if (uploadedImagePath) {
        deleteMediaFromR2(uploadedImagePath).catch(cleanupErr => {
          console.error('[AddProductPage] Gagal membersihkan gambar upload:', cleanupErr);
        });
      }
      console.error('Error adding product:', err);
      setError(err.message || 'Gagal menyimpan produk. Silakan coba lagi.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="screen form-screen">
      <header className="topbar">
        <button className="icon-btn" onClick={() => go(-1)}>
          <ChevronLeft size={22} />
        </button>
        <div className="top-title">Jual Produk</div>
        <span className="detail-header-space" />
      </header>
      <div className="form-service">
        <small>PRODUK UMKM</small>
        <h1>Tambahkan produk baru</h1>
        <p>Isi informasi agar produk Anda dapat diajukan ke e-Pasar.</p>
      </div>
      <form className="service-form" onSubmit={submit}>
        <label className="upload-field">
          <span>Foto produk</span>
          {previewUrl ? (
            <div style={{ position: 'relative', overflow: 'hidden', padding: 0 }}>
              <img
                src={previewUrl}
                alt="Preview"
                style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '12px' }}
              />
            </div>
          ) : (
            <div>
              <ImagePlus size={24} />
              <p>
                Tambahkan foto produk<br />
                <small>JPG, PNG, WEBP · Maks. 5 MB</small>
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

        <Field label="Nama produk" value={form.name} onChange={v => change('name', v)} placeholder="Contoh: Keripik Pisang Mlorah" disabled={uploading} />
        <Field label="Kategori" value={form.category} onChange={v => change('category', v)} placeholder="Contoh: Makanan & Minuman" disabled={uploading} />
        <Field label="Harga" value={form.price} onChange={v => change('price', v)} placeholder="Contoh: Rp12.000" inputMode="numeric" disabled={uploading} />
        <Field label="Deskripsi" value={form.description} onChange={v => change('description', v)} placeholder="Ceritakan produk Anda" area disabled={uploading} />
        <Field label="Lokasi" value={form.place} onChange={v => change('place', v)} placeholder="Dusun dan nama desa" disabled={uploading} />
        <Field label="WhatsApp" value={form.whatsapp} onChange={v => change('whatsapp', v)} placeholder="Nomor WhatsApp penjual" inputMode="tel" disabled={uploading} />

        <button className="submit-service" disabled={uploading}>
          {uploading ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Loader2 className="animate-spin" size={18} /> Mengunggah gambar...
            </span>
          ) : done ? (
            'Pengajuan produk terkirim'
          ) : (
            'Simpan Produk'
          )}
        </button>

        {done && (
          <p className="form-notice">
            Produk Anda berhasil diajukan dan sedang menunggu verifikasi Admin sebelum tampil di e-Pasar.
          </p>
        )}
      </form>
    </main>
  );
}

function Field({ label, value, onChange, placeholder, area, disabled, ...props }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {area ? (
        <textarea required value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} />
      ) : (
        <input required value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} {...props} />
      )}
    </label>
  );
}
