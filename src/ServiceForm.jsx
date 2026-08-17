import React, { useState } from 'react';
import { ChevronLeft, UploadCloud, Loader2, CheckCircle2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { services } from './services';
import { useAppState } from './AppState';
import { uploadAttachment, validateAttachmentFile, deleteStorageFile } from './lib/storage';

export default function ServiceForm() {
  const { serviceId } = useParams();
  const go = useNavigate();
  const { addApplication, checkApplicationLimit, currentUser } = useAppState();
  const service = services.find(item => item.id === serviceId) || services[0];
  const [form, setForm] = useState({
    name: currentUser?.name || '',
    nik: currentUser?.nik || '',
    address: currentUser?.address || '',
    whatsapp: currentUser?.whatsapp || '',
    purpose: '',
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const handleFileChange = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      validateAttachmentFile(file, 10);
      setSelectedFile(file);
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      setFileName(`${file.name} (${sizeMB} MB)`);
    } catch (err) {
      setError(err.message);
      e.target.value = '';
    }
  };

  async function submit(e) {
    e.preventDefault();
    setError('');

    const userId = currentUser?.id;
    if (!userId || userId === 'guest') {
      setError('Anda harus login terlebih dahulu untuk mengajukan surat.');
      return;
    }

    setUploading(true);

    const now = new Date();
    const applicationId = `SRT-${now.getFullYear()}-${String(now.getTime()).slice(-6)}`;
    let attachmentPath = '';

    try {
      // STEP 1: Periksa limit surat via RPC SEBELUM upload file apapun
      // checkApplicationLimit() memanggil Supabase RPC dengan auth.uid() internal
      // Admin otomatis lolos (bypass di AppState)
      const canSubmit = await checkApplicationLimit();
      if (!canSubmit) {
        throw new Error('Anda masih memiliki 3 pengajuan surat yang sedang diproses. Silakan tunggu penyelesaian terlebih dahulu.');
      }

      // STEP 2: Upload file lampiran (hanya setelah limit check lolos)
      if (selectedFile) {
        const uploadResult = await uploadAttachment(selectedFile, userId, applicationId);
        attachmentPath = uploadResult.path;
      }

      // STEP 3: Simpan pengajuan ke database
      // addApplication juga melakukan RPC check internal sebagai defense-in-depth
      const application = await addApplication({
        id: applicationId,
        serviceId: service.id,
        service: service.title,
        applicant: form.name,
        attachment: attachmentPath,
        data: form,
      });

      go('/layanan/track', { state: { applicationId: application.id } });
    } catch (err) {
      // CLEANUP: Jika file sudah terupload tapi insert gagal — hapus agar tidak meninggalkan sampah
      if (attachmentPath) {
        deleteStorageFile('attachments', attachmentPath).catch(cleanupErr => {
          console.error('[ServiceForm] Gagal membersihkan file upload:', cleanupErr);
        });
      }
      console.error('Error submitting application:', err);
      setError(err.message || 'Gagal mengirim pengajuan surat.');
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
        <div className="top-title">Pengajuan Surat</div>
        <span className="detail-header-space" />
      </header>
      <div className="form-service">
        <small>JENIS LAYANAN</small>
        <h1>{service.title}</h1>
        <p>Lengkapi data berikut untuk melanjutkan pengajuan.</p>
      </div>
      <form onSubmit={submit} className="service-form">
        <Field label="Nama Lengkap" value={form.name} onChange={v => change('name', v)} disabled={uploading} />
        <Field label="NIK" value={form.nik} onChange={v => change('nik', v)} inputMode="numeric" disabled={uploading} />
        <Field label="Alamat" value={form.address} onChange={v => change('address', v)} area disabled={uploading} />
        <Field label="Nomor WhatsApp" value={form.whatsapp} onChange={v => change('whatsapp', v)} inputMode="tel" disabled={uploading} />
        <Field label={service.extra} value={form.purpose} onChange={v => change('purpose', v)} area disabled={uploading} />

        <label className="upload-field">
          <span>Upload dokumen <em>(opsional)</em></span>
          <div>
            {fileName ? (
              <>
                <CheckCircle2 size={23} style={{ color: '#00a959' }} />
                <p>
                  Dokumen dipilih:<br />
                  <strong style={{ color: '#1a231e', fontSize: '13px' }}>{fileName}</strong>
                </p>
              </>
            ) : (
              <>
                <UploadCloud size={23} />
                <p>
                  Unggah KTP atau dokumen pendukung<br />
                  <small>PDF, JPG atau PNG · Maks. 10 MB</small>
                </p>
              </>
            )}
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>

        {error && <p className="login-error" style={{ margin: '4px 0 12px', color: '#dc2626', fontSize: '13px' }}>{error}</p>}

        <button className="submit-service" disabled={uploading}>
          {uploading ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Loader2 className="animate-spin" size={18} /> Mengirim Pengajuan...
            </span>
          ) : (
            'Kirim Pengajuan'
          )}
        </button>
      </form>
    </main>
  );
}

function Field({ label, value, onChange, area, disabled, ...props }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {area ? (
        <textarea required value={value} onChange={e => onChange(e.target.value)} disabled={disabled} />
      ) : (
        <input required value={value} onChange={e => onChange(e.target.value)} disabled={disabled} {...props} />
      )}
    </label>
  );
}
