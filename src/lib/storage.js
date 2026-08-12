import { supabase } from './supabase';

// ─── Konstanta ──────────────────────────────────────────────────────────────

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_ATTACHMENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

const R2_WORKER_BASE = 'https://desa-mlorah-storage.fivefast504.workers.dev';
const R2_UPLOAD_ENDPOINT = `${R2_WORKER_BASE}/upload`;

// ─── Auth Helper ────────────────────────────────────────────────────────────

/**
 * Ambil Supabase access token dari sesi aktif.
 * Digunakan sebagai Bearer token untuk endpoint R2 Worker yang terproteksi.
 * Tidak menyimpan atau mengekspos secret — token berasal dari sesi Supabase milik user.
 * Returns null jika user tidak sedang login.
 */
async function getAccessToken() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  } catch {
    return null;
  }
}

// ─── Validasi ───────────────────────────────────────────────────────────────

/**
 * Validasi berkas gambar (JPEG, PNG, WEBP)
 */
export function validateImageFile(file, maxSizeMB = 5) {
  if (!file) throw new Error('File tidak ditemukan.');
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.');
  }
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    throw new Error(`Ukuran gambar terlalu besar. Maksimal ${maxSizeMB} MB.`);
  }
  return true;
}

/**
 * Validasi berkas lampiran surat (JPEG, PNG, PDF)
 */
export function validateAttachmentFile(file, maxSizeMB = 10) {
  if (!file) throw new Error('File tidak ditemukan.');
  if (!ALLOWED_ATTACHMENT_TYPES.includes(file.type)) {
    throw new Error('Format file tidak didukung. Gunakan PDF, JPG, atau PNG.');
  }
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    throw new Error(`Ukuran berkas terlalu besar. Maksimal ${maxSizeMB} MB.`);
  }
  return true;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Dapatkan ekstensi file dari nama file
 */
function getFileExtension(file) {
  const parts = file.name ? file.name.split('.') : [];
  if (parts.length > 1) {
    return parts.pop().toLowerCase();
  }
  if (file.type === 'image/jpeg') return 'jpg';
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'application/pdf') return 'pdf';
  return 'bin';
}

/**
 * Dapatkan Media URL dari R2 path.
 * Kompatibel mundur: jika nilai sudah berupa URL lengkap (http/https), kembalikan apa adanya.
 * Jika path kosong/null, kembalikan string kosong.
 *
 * Contoh:
 *   getMediaUrl('profiles/abc.jpg')
 *   → 'https://desa-mlorah-storage.fivefast504.workers.dev/media/profiles/abc.jpg'
 */
export function getMediaUrl(path) {
  if (!path) return '';
  // Backward compatibility: Supabase URL lama atau URL eksternal tetap dikembalikan apa adanya
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${R2_WORKER_BASE}/media/${path}`;
}

/**
 * Upload file ke Cloudflare R2 via Worker POST /upload
 * Mengembalikan: { path, url }
 */
async function uploadToR2(file, folder) {
  // Ambil token sesi aktif — wajib ada agar upload diterima Worker
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Sesi tidak aktif. Silakan login kembali untuk mengunggah foto.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);

  const response = await fetch(R2_UPLOAD_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => 'Unknown error');
    console.error(`R2 upload failed (${response.status}):`, errText);
    if (response.status === 401) {
      throw new Error('Sesi tidak valid. Silakan login kembali.');
    }
    throw new Error('Foto gagal diunggah. Silakan coba lagi.');
  }

  const result = await response.json();
  if (!result.success) {
    console.error('R2 upload unsuccess result:', result.error);
    throw new Error('Foto gagal diunggah. Silakan coba lagi.');
  }

  return {
    path: result.path,        // path canonical, contoh: profiles/abc.jpg
    url: result.url || getMediaUrl(result.path),
  };
}

// ─── Upload Functions (Public Media → R2) ───────────────────────────────────

/**
 * Upload foto profil warga/admin ke R2 bucket folder: profiles/
 * Path: profiles/{userId}.{ext}
 * Mengembalikan: { path, publicUrl }
 */
export async function uploadProfileImage(file, userId) {
  if (!userId) throw new Error('User ID wajib tersedia.');
  validateImageFile(file, 2);

  const ext = getFileExtension(file);
  // Beri nama unik per user, upsert dengan naming yang konsisten
  const renamedFile = new File([file], `${userId}.${ext}`, { type: file.type });

  const { path, url } = await uploadToR2(renamedFile, 'profiles');

  return {
    path,
    publicUrl: url,
  };
}

/**
 * Upload foto produk UMKM ke R2 bucket folder: products/
 * Path: products/{userId}-{productId}-{timestamp}.{ext}
 * Mengembalikan: { path, publicUrl }
 */
export async function uploadProductImage(file, userId, productId) {
  if (!userId) throw new Error('User ID wajib tersedia.');
  if (!productId) throw new Error('Product ID wajib tersedia.');
  validateImageFile(file, 5);

  const ext = getFileExtension(file);
  const filename = `${userId}-${productId}-${Date.now()}.${ext}`;
  const renamedFile = new File([file], filename, { type: file.type });

  const { path, url } = await uploadToR2(renamedFile, 'products');

  return {
    path,
    publicUrl: url,
  };
}

/**
 * Upload foto berita desa oleh admin ke R2 bucket folder: news/
 * Path: news/{articleId}-{timestamp}.{ext}
 * Mengembalikan: { path, publicUrl }
 */
export async function uploadNewsImage(file, articleId) {
  if (!articleId) throw new Error('Article ID wajib tersedia.');
  validateImageFile(file, 5);

  const ext = getFileExtension(file);
  const renamedFile = new File([file], `${articleId}-${Date.now()}.${ext}`, { type: file.type });

  const { path, url } = await uploadToR2(renamedFile, 'news');

  return {
    path,
    publicUrl: url,
  };
}

// ─── Upload Attachment (Private → Supabase Storage) ─────────────────────────
//
// PENTING — SECURITY:
// Lampiran pengajuan surat adalah data PRIVAT warga.
// Endpoint /media/ pada Cloudflare Worker bersifat PUBLIC — siapapun dapat
// mengakses file jika mengetahui path-nya.
// Oleh karena itu, upload lampiran TETAP menggunakan Supabase Storage bucket
// 'attachments' (private) dengan Signed URL sementara untuk akses yang aman.
// Migrasi attachment ke R2 baru dapat dilakukan setelah Worker mendukung
// autentikasi (token/signed URL) untuk endpoint attachment.

/**
 * Upload lampiran pengajuan surat ke bucket private `attachments` di Supabase Storage
 * Path: attachments/{userId}/{applicationId}/{filename}
 * Mengembalikan: { path }
 */
export async function uploadAttachment(file, userId, applicationId) {
  if (!userId) throw new Error('User ID wajib tersedia.');
  if (!applicationId) throw new Error('Application ID wajib tersedia.');

  validateAttachmentFile(file, 10);

  const safeFilename = file.name ? file.name.replace(/[^a-zA-Z0-9._-]/g, '_') : `doc-${Date.now()}`;
  const path = `${userId}/${applicationId}/${safeFilename}`;

  const { data, error } = await supabase.storage
    .from('attachments')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (error) {
    throw new Error(`Gagal mengunggah lampiran surat: ${error.message}`);
  }

  return {
    path: data.path,
  };
}

/**
 * Buat Signed URL sementara untuk berkas dari bucket private `attachments`
 */
export async function createAttachmentSignedUrl(path, expiresIn = 300) {
  if (!path) throw new Error('Path lampiran wajib tersedia.');

  const { data, error } = await supabase.storage
    .from('attachments')
    .createSignedUrl(path, expiresIn);

  if (error) {
    throw new Error(`Gagal membuat akses berkas privat: ${error.message}`);
  }

  return data.signedUrl;
}

// ─── Legacy: Supabase Storage Public URL ────────────────────────────────────
// Masih dipertahankan agar data lama yang sudah tersimpan sebagai URL Supabase
// tetap bisa ditampilkan dengan benar tanpa perlu migrasi data.

/**
 * Dapatkan Public URL untuk object dari bucket public Supabase Storage.
 * @deprecated Gunakan getMediaUrl() untuk upload baru.
 */
export function getPublicImageUrl(bucket, path) {
  if (!bucket || !path) return '';
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl || '';
}

/**
 * Hapus object berkas dari bucket storage Supabase
 */
export async function deleteStorageFile(bucket, path) {
  if (!bucket || !path) return;

  const { error } = await supabase.storage
    .from(bucket)
    .remove([path]);

  if (error) {
    console.error(`Error deleting storage object from bucket ${bucket}:`, error.message);
  }
}

/**
 * Hapus object media publik (profiles, products, news) dari Cloudflare R2 via Worker DELETE /media/{path}
 * Keamanan:
 * - Hanya mengizinkan folder publik: profiles/, products/, news/
 * - Memblokir dan menolak attachments/ (data privat warga)
 * - Memblokir path traversal (..)
 * - Menolak URL eksternal atau Supabase Storage URL lama (backward compatibility)
 */
export async function deleteMediaFromR2(pathOrUrl) {
  if (!pathOrUrl) return { skipped: true, reason: 'empty_path' };

  let path = String(pathOrUrl).trim();

  // Jika berupa full URL
  if (path.startsWith('http://') || path.startsWith('https://')) {
    // Cek apakah berasal dari domain Worker R2 resmi
    if (!path.startsWith(R2_WORKER_BASE)) {
      return { skipped: true, reason: 'not_r2_domain' };
    }
    // Extract path relatif dari Worker URL (misal https://.../media/products/abc.jpg -> products/abc.jpg)
    const mediaPrefix = `${R2_WORKER_BASE}/media/`;
    if (path.startsWith(mediaPrefix)) {
      path = path.slice(mediaPrefix.length);
    } else {
      return { skipped: true, reason: 'invalid_r2_url_format' };
    }
  }

  // Sanitasi path — hilangkan leading slashes
  path = path.replace(/^\/+/g, '');

  // Proteksi keamanan ketat di frontend:
  // 1. Dilarang path traversal (.. atau //)
  if (path.includes('..') || path.includes('//')) {
    console.warn('[R2 Delete] Rejected unsafe path (path traversal):', path);
    return { skipped: true, reason: 'unsafe_path_traversal' };
  }

  // 2. Dilarang menghapus attachments
  if (path.startsWith('attachments') || path.includes('attachments/')) {
    console.warn('[R2 Delete] Rejected attempt to delete attachment:', path);
    return { skipped: true, reason: 'attachments_forbidden' };
  }

  // 3. Hanya izinkan folder publik yang valid: profiles/, products/, news/
  const isAllowedFolder = path.startsWith('profiles/') || path.startsWith('products/') || path.startsWith('news/');
  if (!isAllowedFolder) {
    console.warn('[R2 Delete] Rejected path outside allowed public media folders:', path);
    return { skipped: true, reason: 'folder_not_allowed' };
  }

  // Ambil token sesi aktif — wajib ada agar delete diterima Worker
  const token = await getAccessToken();
  if (!token) {
    console.warn('[R2 Delete] No active session — delete skipped for security.');
    return { skipped: true, reason: 'no_active_session' };
  }

  try {
    const deleteUrl = `${R2_WORKER_BASE}/media/${path}`;
    const response = await fetch(deleteUrl, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.error(`[R2 Delete] Worker response error (${response.status}):`, errText);
      if (response.status === 401 || response.status === 403) {
        // Tidak boleh expose detail ke UI — hanya log internal
        return { skipped: true, reason: 'auth_rejected_by_worker' };
      }
      return { success: false, error: 'Foto gagal dihapus. Silakan coba lagi.' };
    }

    const result = await response.json();
    return { success: true, ...result };
  } catch (err) {
    console.error('[R2 Delete] Network / worker error:', err);
    return { success: false, error: 'Foto gagal dihapus. Silakan coba lagi.' };
  }
}
