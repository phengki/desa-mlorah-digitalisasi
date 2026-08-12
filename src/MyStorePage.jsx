import React, { useState } from 'react';
import { ChevronLeft, ImagePlus, MapPin, Plus, Store, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from './AppState';
import { uploadProductImage, validateImageFile } from './lib/storage';

export default function MyStorePage() {
  const go = useNavigate();
  const { myOwned: owned, removeProduct, updateProduct, currentUser } = useAppState();
  const [editing, setEditing] = useState(null);

  return (
    <main className="screen simple-screen">
      <header className="topbar">
        <button className="icon-btn" onClick={() => go(-1)}>
          <ChevronLeft size={22} />
        </button>
        <div className="top-title">Toko Saya</div>
        <span className="detail-header-space" />
      </header>
      <section className="store-profile">
        <span>
          <Store size={25} />
        </span>
        <div>
          <h1>UMKM Rasa Mlorah</h1>
          <p>
            <MapPin size={13} /> Dusun Mlorah, Desa Mlorah
          </p>
          <small>Produk lokal pilihan warga</small>
        </div>
      </section>
      <div className="section-head">
        <h2>Produk Saya</h2>
        <Link to="/toko-saya/tambah">Tambah Produk</Link>
      </div>

      {editing ? (
        <ProductEditor
          product={editing}
          currentUser={currentUser}
          onCancel={() => setEditing(null)}
          onSave={updatedProduct => {
            updateProduct(updatedProduct);
            setEditing(null);
          }}
        />
      ) : owned.length ? (
        <div className="my-products">
          {owned.map(product => {
            const st = product.status || 'Disetujui';
            const stText =
              st === 'Menunggu'
                ? 'Menunggu Persetujuan'
                : st === 'Disetujui'
                ? 'Disetujui (Tampil di e-Pasar)'
                : 'Ditolak Admin';
            return (
              <article key={product.id}>
                <img src={product.image} alt={product.name} />
                <div>
                  <h3>{product.name}</h3>
                  <strong>{product.price}</strong>
                  <span className={`product-status-badge status-${st.toLowerCase()}`}>{stText}</span>
                  {product.adminNote && <small className="product-admin-note">Catatan: {product.adminNote}</small>}
                  <div className="product-actions">
                    <button onClick={() => setEditing(product)}>Edit</button>
                    <button
                      className="delete"
                      onClick={() => {
                        if (window.confirm(`Hapus ${product.name}?`)) removeProduct(product.id);
                      }}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="empty-products">Belum ada produk. Tambahkan produk pertama Anda.</p>
      )}

      <Link className="floating-add" to="/toko-saya/tambah">
        <Plus size={20} /> Tambah Produk
      </Link>
    </main>
  );
}

function ProductEditor({ product, currentUser, onCancel, onSave }) {
  const [form, setForm] = useState(product);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(product.image || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const field = (label, key, type = 'text') => (
    <label className="form-field">
      <span>{label}</span>
      <input
        required
        type={type}
        value={form[key] || ''}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
        disabled={uploading}
      />
    </label>
  );

  const handleFileChange = e => {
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

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');

    const userId = currentUser?.id || product.userId;
    if (!userId || userId === 'guest') {
      setError('User harus login untuk menyimpan produk.');
      return;
    }

    setUploading(true);

    try {
      let finalImageUrl = form.image;

      if (selectedFile) {
        const uploadResult = await uploadProductImage(selectedFile, userId, product.id);
        finalImageUrl = uploadResult.publicUrl;
      }

      const amount = Number(String(form.price).replace(/[^0-9]/g, ''));
      onSave({
        ...form,
        amount,
        price: `Rp${amount.toLocaleString('id-ID')}`,
        image: finalImageUrl,
      });
    } catch (err) {
      console.error('Error updating product image:', err);
      setError(err.message || 'Gagal menyimpan perubahan produk.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form className="service-form store-editor" onSubmit={handleSubmit}>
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
            <ImagePlus size={23} />
            <p>
              Ganti foto produk<br />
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

      {field('Nama produk', 'name')}
      {field('Harga', 'price')}
      {field('Kategori', 'category')}
      {field('Lokasi', 'place')}
      {field('WhatsApp', 'whatsapp', 'tel')}

      <div className="editor-actions">
        <button type="button" className="btn-cancel" onClick={onCancel} disabled={uploading}>
          Batal
        </button>
        <button type="submit" className="btn-save" disabled={uploading}>
          {uploading ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Loader2 className="animate-spin" size={16} /> Menyimpan...
            </span>
          ) : (
            'Simpan Perubahan'
          )}
        </button>
      </div>
    </form>
  );
}
