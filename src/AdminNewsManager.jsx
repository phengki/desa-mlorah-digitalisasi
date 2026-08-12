import React, { useState } from 'react';
import { ChevronLeft, Eye, ImagePlus, PenLine, Plus, Trash2, Loader2 } from 'lucide-react';
import { useAppState } from './AppState';
import { uploadNewsImage, validateImageFile } from './lib/storage';

const categories = ['Pengumuman Desa', 'Kegiatan Desa', 'Informasi Pelayanan', 'UMKM Desa', 'Sosial Masyarakat'];
const blank = { title: '', category: 'Pengumuman Desa', author: 'Admin Desa Mlorah', content: '', image: '' };

export default function AdminNewsManager() {
  const { news, addNews, updateNews, removeNews } = useAppState();
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);

  if (adding || editing) {
    return (
      <NewsForm
        article={editing || blank}
        cancel={() => {
          setAdding(false);
          setEditing(null);
        }}
        save={article => {
          if (editing) updateNews(article);
          else addNews(article);
          setAdding(false);
          setEditing(null);
        }}
      />
    );
  }

  return (
    <section className="admin-news">
      <div className="admin-news-header">
        <div>
          <h2>Kelola Berita</h2>
          <p>{news.length} artikel terpublikasi</p>
        </div>
        <button className="admin-add-btn" onClick={() => setAdding(true)}>
          <Plus size={16} /> Tambah Berita
        </button>
      </div>

      {news.length ? (
        <div className="admin-news-list">
          {news.map(article => (
            <article className="admin-news-card" key={article.id}>
              <img
                src={article.image || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85'}
                alt={article.title}
                className="admin-news-img"
              />
              <div className="admin-news-body">
                <div className="admin-news-badge">
                  <span>{article.category || 'Pengumuman Desa'}</span>
                  <small>
                    <Eye size={12} /> {article.views || 0}
                  </small>
                </div>
                <h3>{article.title}</h3>
                <p className="admin-news-meta">
                  {article.author || 'Admin'} · {article.date}
                </p>
                <div className="admin-news-actions">
                  <button className="btn-edit" onClick={() => setEditing(article)}>
                    <PenLine size={14} /> Edit
                  </button>
                  <button
                    className="btn-delete"
                    onClick={() => {
                      if (window.confirm(`Hapus berita "${article.title}"?`)) removeNews(article.id);
                    }}
                  >
                    <Trash2 size={14} /> Hapus
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="admin-empty">
          <p>Belum ada artikel berita.</p>
        </div>
      )}
    </section>
  );
}

function NewsForm({ article, cancel, save }) {
  const [form, setForm] = useState(article);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(article.image || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));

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

  async function submit(e) {
    e.preventDefault();
    setError('');
    setUploading(true);

    try {
      const articleId = form.id || `berita-${Date.now()}`;
      let imageUrl = form.image || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85';

      if (selectedFile) {
        const uploadResult = await uploadNewsImage(selectedFile, articleId);
        imageUrl = uploadResult.publicUrl;
      }

      const now = new Date();
      save({
        ...form,
        id: articleId,
        date: form.date || now.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
        views: form.views || 0,
        image: imageUrl,
      });
    } catch (err) {
      console.error('Error saving news:', err);
      setError(err.message || 'Gagal menyimpan berita. Silakan coba lagi.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="admin-news-form-wrap">
      <div className="admin-news-form-header">
        <button type="button" className="admin-back-link" onClick={cancel} disabled={uploading}>
          <ChevronLeft size={18} /> Kembali
        </button>
        <h2>{article.id ? 'Edit Artikel' : 'Tambah Artikel Baru'}</h2>
      </div>

      <form className="admin-news-form" onSubmit={submit}>
        <label className="form-field">
          <span>Judul Artikel</span>
          <input
            required
            value={form.title}
            onChange={e => change('title', e.target.value)}
            placeholder="Masukkan judul berita desa..."
            disabled={uploading}
          />
        </label>

        <label className="form-field">
          <span>Kategori</span>
          <select value={form.category} onChange={e => change('category', e.target.value)} disabled={uploading}>
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field">
          <span>Penulis</span>
          <input
            required
            value={form.author}
            onChange={e => change('author', e.target.value)}
            placeholder="Nama penulis / Admin"
            disabled={uploading}
          />
        </label>

        <label className="upload-field">
          <span>Foto / Sampul Artikel</span>
          {previewUrl ? (
            <div style={{ position: 'relative', overflow: 'hidden', padding: 0 }}>
              <img
                src={previewUrl}
                alt="Preview Sampul"
                style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '12px' }}
              />
            </div>
          ) : (
            <div>
              <ImagePlus size={23} />
              <p>
                Pilih foto dari perangkat atau masukkan URL gambar<br />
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

        <label className="form-field">
          <span>Atau URL Gambar External</span>
          <input
            type="url"
            value={form.image}
            onChange={e => {
              change('image', e.target.value);
              setPreviewUrl(e.target.value);
            }}
            placeholder="https://images.unsplash.com/..."
            disabled={uploading}
          />
        </label>

        <label className="form-field">
          <span>Isi Artikel</span>
          <textarea
            required
            rows={6}
            value={form.content}
            onChange={e => change('content', e.target.value)}
            placeholder="Tuliskan berita atau pengumuman desa secara lengkap..."
            disabled={uploading}
          />
        </label>

        <div className="admin-form-actions">
          <button type="button" className="btn-cancel" onClick={cancel} disabled={uploading}>
            Batal
          </button>
          <button type="submit" className="btn-save" disabled={uploading}>
            {uploading ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Loader2 className="animate-spin" size={16} /> Menyimpan...
              </span>
            ) : (
              'Simpan Berita'
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
