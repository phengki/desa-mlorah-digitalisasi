import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

import { supabase } from './lib/supabase';
import { deleteMediaFromR2 } from './lib/storage';

const AppState = createContext();

// Legacy profile fallback — dipertahankan untuk kompatibilitas komponen yang belum dimigrasikan
const initialProfile = {
  name: '',
  nik: '',
  kk: '',
  email: '',
  address: '',
  dusun: '',
  whatsapp: '',
  photo: '',
};

const normalizeOwner = product => ({
  ...product,
  sellerId: product.sellerId || 'umkm-rasa-mlorah',
  seller: product.seller || 'UMKM Rasa Mlorah',
});

const isApproved = p => !p.status || p.status === 'Disetujui';

// ─── Konversi profile Supabase → format currentUser & user item AppState ─────
function supabaseProfileToUser(dbProfile) {
  if (!dbProfile) return null;
  return {
    id: dbProfile.id,
    email: dbProfile.email || '',
    username: dbProfile.username || '',
    name: dbProfile.name || '',
    photo: dbProfile.photo || '',
    role: dbProfile.role || 'warga',
    isProfileComplete: dbProfile.is_profile_complete || false,
    dusun: dbProfile.dusun || 'Mlorah',
    rt: dbProfile.rt || '001',
    rw: dbProfile.rw || '001',
    address: dbProfile.address || '',
    whatsapp: dbProfile.whatsapp || '',
    birthDate: dbProfile.birth_date || '',
    nik: dbProfile.nik || '',
    kk: dbProfile.kk || '',
    joinedAt: dbProfile.joined_at
      ? new Date(dbProfile.joined_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
      : '',
  };
}

// ─── Konversi row DB public.applications → format JS Application ─────────────
function mapDbToApplication(row) {
  return {
    id: row.id,
    userId: row.user_id,
    serviceId: row.service_id,
    service: row.service,
    applicant: row.applicant,
    status: row.status || 'Menunggu',
    adminNote: row.admin_note || '',
    attachment: row.attachment || '',
    data: row.form_data || {},
    date: row.date
      ? new Date(row.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
      : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
    rawDate: row.date,
  };
}

// ─── Konversi row DB public.products → format JS Product ──────────────────────
function mapDbToProduct(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    price: row.price,
    amount: Number(row.amount) || 0,
    category: row.category,
    place: row.place,
    seller: row.seller,
    sellerId: row.seller_id || 'umkm-rasa-mlorah',
    whatsapp: row.whatsapp,
    rating: row.rating || '5.0',
    description: row.description,
    image: row.image,
    status: row.status || 'Menunggu',
    adminNote: row.admin_note || '',
    date: row.date
      ? new Date(row.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
      : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
    rawDate: row.date,
  };
}

// ─── Konversi row DB public.notifications → format JS Notification ───────────
function mapDbToNotification(row) {
  return {
    id: row.id,
    userId: row.user_id,
    for: row.for_target || 'warga',
    type: row.type,
    title: row.title,
    text: row.text,
    refId: row.ref_id,
    read: row.is_read || false,
    time: row.time
      ? new Date(row.time).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
      : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
    rawTime: row.time,
  };
}

// ─── Konversi row DB public.news → format JS News Article ─────────────────────
function mapDbToNews(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category || 'Pengumuman Desa',
    author: row.author || 'Admin Desa Mlorah',
    content: row.content,
    image: row.image,
    views: row.views || 0,
    date: row.date
      ? new Date(row.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
      : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
    rawDate: row.date,
  };
}

export function AppStateProvider({ children }) {
  // ── AUTH STATE (Supabase) ──────────────────────────────────────────────────
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Profile untuk kompatibilitas komponen lama (e.g. HomePage, AccountPage)
  const [profile, setProfile] = useState(initialProfile);

  // ── DATA STATE ─────────────────────────────────────────────────────────────
  // User Management dari Supabase public.profiles
  const [dbUsers, setDbUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);

  // Applications dari Supabase — TIDAK diinisialisasi dari localStorage
  // (mencegah data privat warga lama bocor ke sesi baru)
  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);

  // Products dari Supabase — TIDAK diinisialisasi dari localStorage
  const [owned, setOwned] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  // Notifications dari Supabase — TIDAK diinisialisasi dari localStorage
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);

  // Favorites dari Supabase
  const [userFavorites, setUserFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(true);

  // News dari Supabase — inisialisasi kosong, diisi oleh fetchNews()
  const [adminNews, setAdminNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);

  // Bersihkan localStorage keys lama yang tidak lagi digunakan sebagai source of truth
  // (dijalankan sekali saat mount)
  useEffect(() => {
    const legacyKeys = [
      'desa-admin-session',
      'desa-admin-role',
      'desa-users',
      'desa-owned-products',
      'desa-applications',
      'desa-notifications',
      'desa-news',
    ];
    legacyKeys.forEach(key => localStorage.removeItem(key));
  }, []);

  // ── SUPABASE AUTH LISTENER ─────────────────────────────────────────────────
  const fetchAndSetProfile = useCallback(async (authUser) => {
    if (!authUser) {
      setCurrentUser(null);
      setProfile(initialProfile);
      setAuthLoading(false);
      return;
    }

    try {
      const { data: dbProfile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (error) {
        console.error('AppState: Error fetching profile:', error.message);
        const fallback = {
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email || '',
          photo: authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || '',
          role: 'warga',
          isProfileComplete: false,
          dusun: 'Mlorah',
          rt: '001',
          rw: '001',
          address: '',
          whatsapp: '',
          birthDate: '',
          nik: '',
          kk: '',
          joinedAt: '',
        };
        setCurrentUser(fallback);
        setProfile(prev => ({ ...prev, ...fallback }));
      } else {
        const user = supabaseProfileToUser(dbProfile);
        setCurrentUser(user);
        setProfile(prev => ({ ...prev, ...user }));
      }
    } catch (err) {
      console.error('AppState: Unexpected error fetching profile:', err);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      fetchAndSetProfile(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      fetchAndSetProfile(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [fetchAndSetProfile]);

  // ── SUPABASE PROFILES/USERS FETCH (hanya admin/superadmin) ─────────────────
  const fetchUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('joined_at', { ascending: false });

      if (error) {
        console.error('AppState: Error fetching users from Supabase profiles:', error.message);
      } else if (data) {
        const mapped = data.map(supabaseProfileToUser);
        setDbUsers(mapped);
      }
    } catch (err) {
      console.error('AppState: Unexpected error fetching users:', err);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  // 12E: Guard — fetchUsers hanya dijalankan untuk admin/superadmin.
  // Warga biasa tidak membutuhkan data seluruh profiles.
  useEffect(() => {
    const role = currentUser?.role;
    if (!authLoading && currentUser && (role === 'admin' || role === 'superadmin')) {
      fetchUsers();
    } else if (!authLoading) {
      setUsersLoading(false);
    }
  }, [currentUser, authLoading, fetchUsers]);

  // ── SUPABASE APPLICATIONS FETCH ───────────────────────────────────────────
  const fetchApplications = useCallback(async () => {
    if (!currentUser) {
      setApplications([]);
      setApplicationsLoading(false);
      return;
    }

    try {
      setApplicationsLoading(true);
      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .order('date', { ascending: false });

      if (error) {
        console.error('AppState: Error fetching applications:', error.message);
      } else if (data) {
        const mapped = data.map(mapDbToApplication);
        setApplications(mapped);
      }
    } catch (err) {
      console.error('AppState: Unexpected error fetching applications:', err);
    } finally {
      setApplicationsLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!authLoading) {
      fetchApplications();
    }
  }, [currentUser, authLoading, fetchApplications]);

  // ── SUPABASE PRODUCTS FETCH ────────────────────────────────────────────────
  // 12B: Ambil semua products (untuk MyStore + Admin), diurutkan date DESC.
  // Filter isApproved untuk marketplace tetap di client (diperlukan MyStore/Admin view).
  // Limit 500 mencegah fetch tak terbatas sambil tetap meng-cover volume realistis desa.
  const fetchProducts = useCallback(async () => {
    try {
      setProductsLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('date', { ascending: false })
        .limit(500);

      if (error) {
        console.error('AppState: Error fetching products from Supabase:', error.message);
      } else if (data) {
        const mapped = data.map(mapDbToProduct);
        setOwned(mapped);
      }
    } catch (err) {
      console.error('AppState: Unexpected error fetching products:', err);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      fetchProducts();
    }
  }, [currentUser, authLoading, fetchProducts]);

  // ── SUPABASE NOTIFICATIONS FETCH ───────────────────────────────────────────
  // 12F: Limit 50 notifikasi terbaru — notifikasi lama jarang dilihat.
  const fetchNotifications = useCallback(async () => {
    if (!currentUser) {
      setNotifications([]);
      setNotificationsLoading(false);
      return;
    }

    try {
      setNotificationsLoading(true);
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('time', { ascending: false })
        .limit(50);

      if (error) {
        console.error('AppState: Error fetching notifications from Supabase:', error.message);
      } else if (data) {
        const mapped = data.map(mapDbToNotification);
        setNotifications(mapped);
      }
    } catch (err) {
      console.error('AppState: Unexpected error fetching notifications:', err);
    } finally {
      setNotificationsLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!authLoading) {
      fetchNotifications();
    }
  }, [currentUser, authLoading, fetchNotifications]);

  // ── SUPABASE FAVORITES FETCH ───────────────────────────────────────────────
  const fetchFavorites = useCallback(async () => {
    if (!currentUser) {
      setUserFavorites([]);
      setFavoritesLoading(false);
      return;
    }

    try {
      setFavoritesLoading(true);
      const { data, error } = await supabase
        .from('favorites')
        .select('product_id');

      if (error) {
        console.error('AppState: Error fetching favorites from Supabase:', error.message);
      } else if (data) {
        const favIds = data.map(row => row.product_id);
        setUserFavorites(favIds);
      }
    } catch (err) {
      console.error('AppState: Unexpected error fetching favorites:', err);
    } finally {
      setFavoritesLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!authLoading) {
      fetchFavorites();
    }
  }, [currentUser, authLoading, fetchFavorites]);

  // ── SUPABASE NEWS FETCH ────────────────────────────────────────────────────
  // 12C: select('*') dipertahankan karena NewsDetail membaca content dari state yang sama.
  // Limit 100 mencegah fetch tak terbatas — realistis untuk berita desa.
  const fetchNews = useCallback(async () => {
    try {
      setNewsLoading(true);
      const { data, error } = await supabase
        .from('news')
        .select('*')
        .order('date', { ascending: false })
        .limit(100);

      if (error) {
        console.error('AppState: Error fetching news from Supabase:', error.message);
      } else if (data) {
        const mapped = data.map(mapDbToNews);
        setAdminNews(mapped);
      }
    } catch (err) {
      console.error('AppState: Unexpected error fetching news:', err);
    } finally {
      setNewsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      fetchNews();
    }
  }, [authLoading, fetchNews]);

  // ── SYNC profile ke state lokal (untuk kompatibilitas komponen lama) ─────────
  useEffect(() => {
    if (currentUser) {
      setProfile(prev => ({ ...prev, ...currentUser }));
    }
  }, [currentUser]);

  // ── localStorage NON-AUTH: data publik saja (news cache public) ───────────
  // CATATAN KEAMANAN: Data privat warga (applications, owned, notifications)
  // TIDAK disimpan ke localStorage untuk mencegah data flashing antar-sesi.
  // Supabase adalah satu-satunya source of truth.

  // ── Derived data (terisolasi per user) ────────────────────────────────────
  const currentUserId = currentUser?.id || 'guest';
  const myOwned = useMemo(() => owned.filter(p => p.userId === currentUserId), [owned, currentUserId]);
  const myApplications = useMemo(() => applications.filter(a => a.userId === currentUserId), [applications, currentUserId]);
  const myFavorites = useMemo(() => userFavorites, [userFavorites]);
  const myNotifications = useMemo(() =>
    notifications.filter(n => n.for === 'warga' && (n.userId === currentUserId || !n.userId)),
    [notifications, currentUserId]
  );

  // ── Derived global data (Supabase as source of truth) ────────────────────
  const products = useMemo(() => owned.filter(isApproved), [owned]);
  const news = useMemo(() => adminNews, [adminNews]);

  // ── NOTIFICATION HELPERS (Supabase RPC & Queries) ──────────────────────────
  const mkNotif = (type, title, text, refId, forTarget = 'warga', targetUserId = null) => ({
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1e4)}`,
    type,
    for: forTarget,
    userId: targetUserId || (forTarget === 'warga' ? currentUserId : undefined),
    title,
    text,
    refId,
    time: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
    read: false,
  });

  const addNotification = async (notif) => {
    const tempId = `temp-notif-${Date.now()}`;
    const tempNotif = {
      id: tempId,
      userId: notif.userId || (notif.for === 'warga' ? currentUserId : undefined),
      for: notif.for || 'warga',
      type: notif.type,
      title: notif.title,
      text: notif.text,
      refId: notif.refId,
      read: false,
      time: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
    };

    setNotifications(prev => [tempNotif, ...prev]);

    if (currentUser && currentUser.id !== 'guest') {
      try {
        const { error } = await supabase.rpc('send_notification', {
          p_type: notif.type,
          p_title: notif.title,
          p_text: notif.text,
          p_ref_id: notif.refId || null,
          p_for_target: notif.for || 'warga',
          p_target_user_id: notif.userId || null,
        });

        if (error) {
          console.error('AppState: Error sending notification via RPC:', error.message);
        } else {
          fetchNotifications();
        }
      } catch (err) {
        console.error('AppState: Unexpected error sending notification via RPC:', err);
      }
    }
  };

  const markRead = (id) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));

    if (typeof id === 'string' && !id.startsWith('temp-')) {
      supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('AppState: Error marking notification read in Supabase:', error.message);
          }
        });
    }
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));

    const unreadIds = notifications.filter(n => !n.read && !String(n.id).startsWith('temp-')).map(n => n.id);
    if (unreadIds.length > 0) {
      supabase
        .from('notifications')
        .update({ is_read: true })
        .in('id', unreadIds)
        .then(({ error }) => {
          if (error) {
            console.error('AppState: Error marking all notifications read in Supabase:', error.message);
          }
        });
    }
  };

  // ── FAVORITES FUNCTIONS (Supabase public.favorites) ────────────────────────
  const toggleFavorite = async (productId) => {
    if (!productId) return;

    const isFav = userFavorites.includes(productId);
    const nextFavorites = isFav
      ? userFavorites.filter(id => id !== productId)
      : [...userFavorites, productId];

    setUserFavorites(nextFavorites);

    if (currentUser && currentUser.id !== 'guest') {
      try {
        if (isFav) {
          const { error } = await supabase
            .from('favorites')
            .delete()
            .eq('user_id', currentUser.id)
            .eq('product_id', productId);

          if (error) {
            console.error('AppState: Error deleting favorite from Supabase:', error.message);
            setUserFavorites(userFavorites);
          }
        } else {
          const { error } = await supabase
            .from('favorites')
            .insert({
              user_id: currentUser.id,
              product_id: productId,
            });

          if (error) {
            console.error('AppState: Error inserting favorite to Supabase:', error.message);
            setUserFavorites(userFavorites);
          }
        }
      } catch (err) {
        console.error('AppState: Unexpected error toggling favorite:', err);
        setUserFavorites(userFavorites);
      }
    }
  };

  // ── NEWS FUNCTIONS (Supabase public.news) ──────────────────────────────────
  const addNews = (article) => {
    const now = new Date();
    const id = article.id || `berita-${Date.now()}`;
    const next = {
      ...article,
      id,
      date: article.date || now.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
      views: article.views || 0,
    };

    setAdminNews(items => [next, ...items]);

    const dbPayload = {
      id,
      title: article.title,
      category: article.category || 'Pengumuman Desa',
      author: article.author || 'Admin Desa Mlorah',
      content: article.content || '',
      image: article.image || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85',
      views: article.views || 0,
      date: now.toISOString(),
    };

    supabase
      .from('news')
      .insert(dbPayload)
      .select()
      .single()
      .then(({ data: insertedRow, error }) => {
        if (error) {
          console.error('AppState: Error inserting news to Supabase:', error.message);
        } else if (insertedRow) {
          const mapped = mapDbToNews(insertedRow);
          setAdminNews(items => items.map(n => n.id === id ? mapped : n));
        }
      });

    return next;
  };

  const updateNews = async (updated) => {
    const targetArticle = adminNews.find(a => a.id === updated.id);
    const oldImage = targetArticle?.image;

    setAdminNews(items => {
      const exists = items.some(a => a.id === updated.id);
      if (exists) return items.map(a => a.id === updated.id ? { ...a, ...updated } : a);
      return items;
    });

    const updatePayload = {};
    if (updated.title !== undefined) updatePayload.title = updated.title;
    if (updated.category !== undefined) updatePayload.category = updated.category;
    if (updated.author !== undefined) updatePayload.author = updated.author;
    if (updated.content !== undefined) updatePayload.content = updated.content;
    if (updated.image !== undefined) updatePayload.image = updated.image;
    if (updated.views !== undefined) updatePayload.views = updated.views;

    const { error } = await supabase
      .from('news')
      .update(updatePayload)
      .eq('id', updated.id);

    if (error) {
      console.error('[AppState] Error updating news in Supabase:', error.message);
      fetchNews();
      throw new Error('Gagal memperbarui berita.');
    }

    // DB UPDATE SUCCESS -> Delete old image from R2 if image changed
    if (oldImage && updated.image && oldImage !== updated.image) {
      deleteMediaFromR2(oldImage).catch(err => {
        console.error('[R2 News] Failed to delete old news image:', err);
      });
    }
  };

  const removeNews = async (id) => {
    const targetArticle = adminNews.find(a => a.id === id);
    const oldImage = targetArticle?.image;

    setAdminNews(items => items.filter(a => a.id !== id));

    const { error } = await supabase
      .from('news')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[AppState] Error deleting news from Supabase:', error.message);
      fetchNews();
      return;
    }

    // DB DELETE SUCCESS -> Delete news image from R2
    if (oldImage) {
      deleteMediaFromR2(oldImage).catch(err => {
        console.error('[R2 News] Failed to delete news image on delete:', err);
      });
    }
  };

  // ── AUTH FUNCTIONS (Supabase) ─────────────────────────────────────────────
  // redirectAfter: path yang ingin dituju setelah OAuth callback selesai
  // Disimpan di sessionStorage agar bertahan saat browser redirect ke Google dan kembali
  const loginWithGoogle = async (redirectAfter = '/') => {
    if (redirectAfter && redirectAfter !== '/') {
      sessionStorage.setItem('auth_redirect_after', redirectAfter);
    } else {
      sessionStorage.removeItem('auth_redirect_after');
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) throw error;
  };

  const loginWithEmailPassword = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
  };

  const loginWithUsernamePassword = async (usernameOrEmail, password) => {
    let emailToUse = usernameOrEmail.trim();

    if (!emailToUse.includes('@')) {
      const { data: userProfile, error: profileErr } = await supabase
        .from('profiles')
        .select('email')
        .eq('username', emailToUse.toLowerCase())
        .maybeSingle();

      if (profileErr || !userProfile || !userProfile.email) {
        throw new Error('Username tidak ditemukan.');
      }
      emailToUse = userProfile.email;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    if (error) throw error;
    return data.user;
  };

  const updatePassword = async (newPassword) => {
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return data;
  };

  const deleteAccount = async () => {
    if (!currentUser) return;

    const { error: profileErr } = await supabase
      .from('profiles')
      .delete()
      .eq('id', currentUser.id);

    if (profileErr) console.error('AppState: Error deleting profile record:', profileErr.message);

    await supabase.auth.signOut();
    setCurrentUser(null);
    setProfile(initialProfile);
  };

  const logoutUser = async () => {
    // Bersihkan private state React terlebih dahulu untuk mencegah data flash
    setApplications([]);
    setOwned([]);
    setNotifications([]);
    setUserFavorites([]);
    setDbUsers([]);
    setCurrentUser(null);
    setProfile(initialProfile);

    // Hapus semua legacy localStorage keys yang berkaitan dengan sesi
    const sessionKeys = [
      'desa-admin-session',
      'desa-admin-role',
      'desa-users',
      'desa-owned-products',
      'desa-applications',
      'desa-notifications',
    ];
    sessionKeys.forEach(key => localStorage.removeItem(key));

    // Logout dari Supabase (ini yang memicu onAuthStateChange)
    await supabase.auth.signOut();
  };

  const completeWargaProfile = async (profileData) => {
    if (!currentUser) throw new Error('Tidak ada user yang sedang login');

    const updatePayload = {
      name: profileData.name,
      birth_date: profileData.birthDate || null,
      dusun: profileData.dusun,
      rt: profileData.rt,
      rw: profileData.rw,
      is_profile_complete: true,
    };

    if (profileData.username) {
      updatePayload.username = profileData.username.toLowerCase().trim();
    }

    const { data: updatedProfile, error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', currentUser.id)
      .select()
      .single();

    if (error) throw error;

    const user = supabaseProfileToUser(updatedProfile);
    setCurrentUser(user);
    setProfile(prev => ({ ...prev, ...user }));

    addNotification(mkNotif(
      'user',
      'Pengguna Baru Bergabung',
      `Pengguna baru bergabung:\nNama: ${user.name}\nDusun: ${user.dusun}\nRT/RW: RT ${user.rt}/RW ${user.rw}`,
      user.id,
      'admin'
    ));

    return user;
  };

  const updateUserProfile = async (profileData) => {
    if (!currentUser) return;
    const oldPhoto = currentUser.photo || profile.photo;

    const updatePayload = {};
    if (profileData.name !== undefined) updatePayload.name = profileData.name;
    if (profileData.username !== undefined) updatePayload.username = profileData.username ? profileData.username.toLowerCase().trim() : null;
    if (profileData.isProfileComplete !== undefined) updatePayload.is_profile_complete = profileData.isProfileComplete;
    if (profileData.photo !== undefined) updatePayload.photo = profileData.photo;
    if (profileData.address !== undefined) updatePayload.address = profileData.address;
    if (profileData.whatsapp !== undefined) updatePayload.whatsapp = profileData.whatsapp;
    if (profileData.dusun !== undefined) updatePayload.dusun = profileData.dusun;
    if (profileData.rt !== undefined) updatePayload.rt = profileData.rt;
    if (profileData.rw !== undefined) updatePayload.rw = profileData.rw;
    if (profileData.birthDate !== undefined) updatePayload.birth_date = profileData.birthDate || null;
    if (profileData.nik !== undefined) updatePayload.nik = profileData.nik || null;
    if (profileData.kk !== undefined) updatePayload.kk = profileData.kk || null;

    const { data: updatedProfile, error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', currentUser.id)
      .select()
      .single();

    if (error) throw error;

    const user = supabaseProfileToUser(updatedProfile);
    setCurrentUser(user);
    setProfile(prev => ({ ...prev, ...user }));

    // DB UPDATE SUCCESS -> Delete old photo from R2 if changed
    if (oldPhoto && profileData.photo && oldPhoto !== profileData.photo) {
      deleteMediaFromR2(oldPhoto).catch(err => {
        console.error('[R2 Profile] Failed to delete old profile photo:', err);
      });
    }
  };

  // ── USER MANAGEMENT FUNCTIONS (Supabase public.profiles & RPC) ────────────
  const updateUserRole = async (userId, newRole) => {
    if (!currentUser) return;

    // Optimistic UI Update
    setDbUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    if (currentUser?.id === userId) {
      setCurrentUser(prev => ({ ...prev, role: newRole }));
      setProfile(prev => ({ ...prev, role: newRole }));
    }

    try {
      const { data, error } = await supabase.rpc('update_user_role', {
        target_user_id: userId,
        new_role: newRole,
      });

      if (error) {
        console.error('AppState: Error updating user role in Supabase:', error.message);
        fetchUsers();
        throw new Error(error.message || 'Gagal mengubah role pengguna di Supabase');
      } else {
        fetchUsers();
        return data;
      }
    } catch (err) {
      console.error('AppState: Unexpected error updating user role:', err);
      fetchUsers();
      throw err;
    }
  };

  const addAdminUser = async (adminData) => {
    const existing = dbUsers.find(u => u.email.toLowerCase() === adminData.email.toLowerCase());
    if (existing) {
      await updateUserRole(existing.id, adminData.role || 'admin');
      return existing;
    } else {
      throw new Error(`Pengguna dengan email "${adminData.email}" belum terdaftar di database Desa Mlorah. Pengguna harus mendaftar/login terlebih dahulu.`);
    }
  };

  // ── LIMIT CHECK HELPERS (Supabase RPC — SECURITY DEFINER + auth.uid()) ───────
  // Kedua fungsi ini memanggil RPC yang menggunakan auth.uid() internal.
  // Client TIDAK bisa memanipulasi user_id. Admin selalu bypass limit.

  const checkApplicationLimit = useCallback(async () => {
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';
    if (isAdmin || !currentUser || currentUser.id === 'guest') return true;

    const { data, error } = await supabase.rpc('check_application_limit');
    if (error) throw new Error('Gagal memeriksa batas pengajuan surat. Coba lagi.');
    return !!data;
  }, [currentUser]);

  const checkProductLimit = useCallback(async () => {
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';
    if (isAdmin || !currentUser || currentUser.id === 'guest') return true;

    const { data, error } = await supabase.rpc('check_product_limit');
    if (error) throw new Error('Gagal memeriksa batas produk. Coba lagi.');
    return !!data;
  }, [currentUser]);

  // ── PRODUCT FUNCTIONS (Supabase public.products) ───────────────────────────
  // addProduct — async: RPC limit check (SECURITY DEFINER) WAJIB lolos sebelum insert
  // Admin bypass limit. Rollback optimistic update jika insert gagal.
  const addProduct = async (product) => {
    if (!currentUser || currentUser.id === 'guest') {
      throw new Error('User harus login untuk menambahkan produk.');
    }

    // Guard: RPC limit check via Supabase (menggunakan auth.uid() internal)
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';
    if (!isAdmin) {
      const { data: canAdd, error: limitError } = await supabase.rpc('check_product_limit');
      if (limitError) {
        throw new Error('Gagal memeriksa batas produk. Coba lagi.');
      }
      if (!canAdd) {
        throw new Error('Anda sudah memiliki 3 produk yang menunggu verifikasi admin.');
      }
    }

    const amount = Number(String(product.price).replace(/[^0-9]/g, '')) || product.amount || 0;
    const formattedPrice = product.price.startsWith('Rp') ? product.price : `Rp${amount.toLocaleString('id-ID')}`;

    const tempId = `temp-${Date.now()}`;
    const newProd = {
      id: tempId,
      userId: currentUser.id,
      name: product.name,
      price: formattedPrice,
      amount,
      category: product.category,
      place: product.place || 'Mlorah',
      seller: product.seller || currentUser.name || 'UMKM Rasa Mlorah',
      sellerId: product.sellerId || 'umkm-rasa-mlorah',
      whatsapp: product.whatsapp || currentUser.whatsapp || '',
      rating: product.rating || '5.0',
      description: product.description || '',
      image: product.image || 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85',
      status: 'Menunggu',
      adminNote: '',
      date: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
    };

    // Optimistic UI update
    setOwned(items => [newProd, ...items]);

    addNotification(mkNotif(
      'umkm',
      'Pengajuan Produk UMKM',
      `Produk "${newProd.name}" oleh ${newProd.seller} menunggu verifikasi.`,
      tempId,
      'admin'
    ));

    const dbPayload = {
      user_id: currentUser.id,
      name: product.name,
      price: formattedPrice,
      amount,
      category: product.category,
      place: product.place || 'Mlorah',
      seller: product.seller || currentUser.name || 'UMKM Rasa Mlorah',
      seller_id: product.sellerId || 'umkm-rasa-mlorah',
      whatsapp: product.whatsapp || currentUser.whatsapp || '',
      rating: product.rating || '5.0',
      description: product.description || '',
      image: product.image || 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85',
      status: 'Menunggu',
      admin_note: '',
      date: new Date().toISOString(),
    };

    const { data: insertedRow, error: insertError } = await supabase
      .from('products')
      .insert(dbPayload)
      .select()
      .single();

    if (insertError) {
      // Rollback optimistic update
      setOwned(items => items.filter(p => p.id !== tempId));
      console.error('AppState: Error inserting product to Supabase:', insertError.message);
      throw new Error('Gagal menyimpan produk. Silakan coba lagi.');
    }

    if (insertedRow) {
      const mapped = mapDbToProduct(insertedRow);
      setOwned(items => items.map(p => p.id === tempId ? mapped : p));
    }

    return newProd;
  };

  const removeProduct = async (id) => {
    const targetProduct = owned.find(product => product.id === id);
    const oldImage = targetProduct?.image;

    setOwned(items => items.filter(product => product.id !== id));

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[AppState] Error deleting product from Supabase:', error.message);
      fetchProducts();
      return;
    }

    // DB DELETE SUCCESS -> Delete product image from R2
    if (oldImage) {
      deleteMediaFromR2(oldImage).catch(err => {
        console.error('[R2 Product] Failed to delete product image on delete:', err);
      });
    }
  };

  const updateProduct = async (next) => {
    const targetProduct = owned.find(product => product.id === next.id);
    const oldImage = targetProduct?.image;

    const normalized = normalizeOwner(next);
    const updated = {
      ...normalized,
      userId: normalized.userId || currentUserId,
      status: normalized.status === 'Ditolak' ? 'Menunggu' : (normalized.status || 'Menunggu'),
    };
    setOwned(items => items.map(product => product.id === updated.id ? updated : product));

    const updatePayload = {
      name: updated.name,
      price: updated.price,
      amount: updated.amount,
      category: updated.category,
      place: updated.place,
      whatsapp: updated.whatsapp,
      description: updated.description,
      image: updated.image,
      status: updated.status,
    };

    const { error } = await supabase
      .from('products')
      .update(updatePayload)
      .eq('id', updated.id);

    if (error) {
      console.error('[AppState] Error updating product in Supabase:', error.message);
      fetchProducts();
      throw new Error('Gagal memperbarui produk.');
    }

    // DB UPDATE SUCCESS -> Delete old product image from R2 if image changed
    if (oldImage && updated.image && oldImage !== updated.image) {
      deleteMediaFromR2(oldImage).catch(err => {
        console.error('[R2 Product] Failed to delete old product image:', err);
      });
    }
  };

  const updateProductStatus = async (id, status, adminNote) => {
    const prod = owned.find(p => p.id === id);
    const prevOwned = [...owned];
    setOwned(items => items.map(p => p.id === id ? { ...p, status, adminNote: adminNote !== undefined ? adminNote : p.adminNote } : p));

    const pname = prod?.name || 'Produk Anda';
    const targetUserId = prod?.userId || 'usr-1';

    const { error } = await supabase
      .from('products')
      .update({ status, admin_note: adminNote !== undefined ? adminNote : '' })
      .eq('id', id);

    if (error) {
      console.error('[AppState] Error updating product status in Supabase:', error.message);
      setOwned(prevOwned);
      throw new Error('Gagal memperbarui status produk.');
    }

    if (status === 'Disetujui') addNotification(mkNotif('umkm', 'Produk UMKM', `${pname} telah disetujui dan kini tampil di e-Pasar.`, id, 'warga', targetUserId));
    else if (status === 'Ditolak') addNotification(mkNotif('umkm', 'Produk UMKM', `${pname} ditolak.${adminNote ? ` Catatan: ${adminNote.slice(0, 70)}${adminNote.length > 70 ? '...' : ''}` : ' Silakan perbaiki sesuai catatan admin.'}`, id, 'warga', targetUserId));
  };

  // ── APPLICATION FUNCTIONS (Supabase public.applications) ──────────────────
  // addApplication — async: RPC limit check (SECURITY DEFINER) WAJIB lolos sebelum insert
  // Admin bypass limit. Rollback optimistic update jika insert gagal.
  const addApplication = async (data) => {
    // Guard: RPC limit check via Supabase (menggunakan auth.uid() internal)
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';
    if (!isAdmin && currentUser && currentUser.id !== 'guest') {
      const { data: canSubmit, error: limitError } = await supabase.rpc('check_application_limit');
      if (limitError) {
        throw new Error('Gagal memeriksa batas pengajuan surat. Coba lagi.');
      }
      if (!canSubmit) {
        throw new Error('Anda masih memiliki 3 pengajuan surat yang sedang diproses. Silakan tunggu penyelesaian terlebih dahulu.');
      }
    }

    const now = new Date();
    const id = data?.id || `SRT-${now.getFullYear()}-${String(now.getTime()).slice(-6)}`;
    const application = {
      id,
      userId: currentUserId,
      status: 'Menunggu',
      adminNote: '',
      attachment: '',
      ...data,
      date: now.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
    };

    // Optimistic UI update
    setApplications(items => [application, ...items]);

    addNotification(mkNotif(
      'surat',
      'Pengajuan Surat Baru',
      `Pengajuan ${application.service} baru dari ${application.applicant}.`,
      application.id,
      'admin'
    ));

    if (currentUser && currentUser.id !== 'guest') {
      const { error: insertError } = await supabase
        .from('applications')
        .insert({
          id,
          user_id: currentUser.id,
          service_id: data.serviceId || 'umum',
          service: data.service || 'Surat Kependudukan',
          applicant: data.applicant || currentUser.name || 'Warga',
          status: 'Menunggu',
          admin_note: '',
          attachment: data?.attachment || '',
          form_data: data.data || data,
          date: now.toISOString(),
        });

      if (insertError) {
        // Rollback optimistic update
        setApplications(items => items.filter(a => a.id !== id));
        console.error('AppState: Error inserting application to Supabase:', insertError.message);
        throw new Error('Gagal menyimpan pengajuan. Silakan coba lagi.');
      }
    }

    return application;
  };

  const updateApplicationStatus = (id, status) => {
    const app = applications.find(i => i.id === id);
    setApplications(items => items.map(item => item.id === id ? { ...item, status } : item));

    const msgs = {
      'Disetujui': `Pengajuan ${app?.service || 'surat'} Anda telah disetujui oleh perangkat desa.`,
      'Ditolak': `Pengajuan ${app?.service || 'surat'} Anda ditolak. Silakan lihat catatan dari perangkat desa.`,
      'Selesai': `Pengajuan ${app?.service || 'surat'} Anda telah selesai diproses.`,
      'Diproses': `Pengajuan ${app?.service || 'surat'} Anda sedang diproses oleh perangkat desa.`,
    };
    const targetUserId = app?.userId || 'usr-1';
    if (msgs[status]) addNotification(mkNotif('surat', 'Pelayanan Surat', msgs[status], id, 'warga', targetUserId));

    supabase
      .from('applications')
      .update({ status })
      .eq('id', id)
      .then(({ error }) => {
        if (error) {
          console.error('AppState: Error updating application status in Supabase:', error.message);
        }
      });
  };

  const updateApplicationNote = (id, adminNote, attachment) => {
    const app = applications.find(i => i.id === id);
    setApplications(items =>
      items.map(item =>
        item.id === id
          ? { ...item, adminNote, attachment: attachment !== undefined ? attachment : item.attachment }
          : item
      )
    );
    const targetUserId = app?.userId || 'usr-1';
    if (adminNote && adminNote.trim())
      addNotification(mkNotif('surat', 'Catatan Perangkat Desa', `Perangkat desa memberikan catatan baru: "${adminNote.slice(0, 80)}${adminNote.length > 80 ? '...' : ''}"`, id, 'warga', targetUserId));

    const updatePayload = {};
    if (adminNote !== undefined) updatePayload.admin_note = adminNote;
    if (attachment !== undefined) updatePayload.attachment = attachment;

    supabase
      .from('applications')
      .update(updatePayload)
      .eq('id', id)
      .then(({ error }) => {
        if (error) {
          console.error('AppState: Error updating application note in Supabase:', error.message);
        }
      });
  };

  // ── CONTEXT VALUE ──────────────────────────────────────────────────────────
  const value = useMemo(() => ({
    // Auth
    authLoading,
    currentUser,
    profile,
    setProfile,
    logoutUser,
    loginWithGoogle,
    loginWithEmailPassword,
    loginWithUsernamePassword,
    completeWargaProfile,
    updateUserProfile,
    updatePassword,
    deleteAccount,
    // User management (Supabase public.profiles & RPC)
    users: dbUsers,
    usersLoading,
    updateUserRole,
    addAdminUser,
    refetchUsers: fetchUsers,
    // Limit check helpers (RPC — SECURITY DEFINER, auth.uid() internal)
    checkApplicationLimit,
    checkProductLimit,
    // Products (Supabase)
    products,
    allProducts: owned,
    owned,
    myOwned,
    productsLoading,
    addProduct,
    removeProduct,
    updateProduct,
    updateProductStatus,
    refetchProducts: fetchProducts,
    // Applications (Supabase)
    applications,
    myApplications,
    applicationsLoading,
    addApplication,
    updateApplicationStatus,
    updateApplicationNote,
    refetchApplications: fetchApplications,
    // Notifications (Supabase)
    notifications,
    myNotifications,
    notificationsLoading,
    addNotification,
    markRead,
    markAllRead,
    refetchNotifications: fetchNotifications,
    // Favorites (Supabase)
    favorites: myFavorites,
    favoritesLoading,
    toggleFavorite,
    refetchFavorites: fetchFavorites,
    // News (Supabase)
    news,
    adminNews,
    newsLoading,
    addNews,
    updateNews,
    removeNews,
    refetchNews: fetchNews,
  }), [
    authLoading, currentUser, profile, dbUsers, usersLoading, fetchUsers,
    checkApplicationLimit, checkProductLimit,
    products, owned, myOwned, productsLoading, fetchProducts,
    applications, myApplications, applicationsLoading, fetchApplications,
    notifications, myNotifications, notificationsLoading, fetchNotifications,
    myFavorites, favoritesLoading, fetchFavorites,
    news, adminNews, newsLoading, fetchNews,
  ]);

  return <AppState.Provider value={value}>{children}</AppState.Provider>;
}

export const useAppState = () => useContext(AppState);
