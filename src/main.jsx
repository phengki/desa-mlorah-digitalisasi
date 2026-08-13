import React,{useState,useEffect} from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { Bell, ChevronLeft, ChevronRight, CircleHelp, Eye, FileText, Headphones, Heart, History, Home, LogOut, MapPin, PackageCheck, Phone, Search, Settings, ShoppingBag, Star, Store, UserRound } from 'lucide-react';
import ProductDetail from './ProductDetail';
import NewsDetail from './NewsDetail';
import ServicePage from './ServicePage';
import ServiceForm from './ServiceForm';
import TrackingPage from './TrackingPage';
import ProfilePage from './ProfilePage';
import EditProfilePage from './EditProfilePage';
import MyStorePage from './MyStorePage';
import AddProductPage from './AddProductPage';
import FavoritesPage from './FavoritesPage';
import HelpPage from './HelpPage';
import ContactPage from './ContactPage';
import VillageProfilePage from './VillageProfilePage';
import NotificationPage from './NotificationPage';
import SellerStorePage from './SellerStorePage';
import AdminDashboardPage from './AdminDashboardPage';
import AdminLoginPage from './AdminLoginPage';
import WargaLoginPage from './WargaLoginPage';
import { AppStateProvider, useAppState } from './AppState';
import './style.css';

function Header({ title }) { const go = useNavigate(); return <header className="topbar"><div className="brand-mark">m</div><div className="top-title">{title}</div><button className="icon-btn" onClick={() => go('/notifikasi')}><Bell size={20} /></button></header> }

function BottomNavigation() { return <nav className="bottom-nav">{[['/', Home, 'Beranda'], ['/pasar', ShoppingBag, 'e-Pasar'], ['/berita', FileText, 'Berita'], ['/akun', UserRound, 'Akun']].map(([to, I, l]) => <NavLink key={to} to={to} end={to === '/'}><span><I size={21} /></span><small>{l}</small></NavLink>)}</nav> }

function ServiceCard({ icon: I, title, tint, to }) { return <Link className="service-card service-link" to={to}><span style={{ background: tint }}><I size={22} /></span><small>{title}</small></Link> }

function ProductCard({ product, compact = false }) { const { favorites, toggleFavorite } = useAppState(); const active = favorites.includes(product.id); return <Link to={`/pasar/${product.id}`} className={'product-card ' + (compact ? 'compact' : '')}><img src={product.image} alt={product.name} /><div className="product-copy"><button className={'favorite-button ' + (active ? 'active' : '')} onClick={e => { e.preventDefault(); toggleFavorite(product.id) }} aria-label="Favorit"><Heart size={15} fill={active ? 'currentColor' : 'none'} /></button><span className="rating"><Star size={11} fill="currentColor" /> {product.rating}</span><strong>{product.price}</strong><h3>{product.name}</h3><p><MapPin size={12} /> {product.place}</p></div></Link> }

function NewsCard({ item, horizontal = false }) { const category = item.category || 'Pengumuman Desa'; return <Link to={`/berita/${item.id}`} className={'news-card ' + (horizontal ? 'horizontal' : '')}><img src={item.image} alt="" /><div><span className="source">{category}</span><h3>{item.title}</h3><div className="news-meta"><span>{item.author} · {item.date}</span>{!horizontal && <span><Eye size={15} /> {item.views}</span>}</div></div></Link> }

function ProfileSection({ icon: I, title, subtitle, to, onClick, danger = false }) {
  if (onClick) {
    return (
      <button onClick={onClick} className="profile-row" style={{ width: '100%', textAlign: 'left', border: 0, background: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
        <span className="profile-ic" style={danger ? { background: '#fef2f2', color: '#ef4444' } : undefined}>{I && <I size={20} />}</span>
        <div className="profile-row-text">
          <h3 style={danger ? { color: '#dc2626' } : undefined}>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <ChevronRight size={16} className="profile-row-chevron" />
      </button>
    );
  }
  return (
    <Link to={to} className="profile-row">
      <span className="profile-ic">{I && <I size={20} />}</span>
      <div className="profile-row-text">
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>
      <ChevronRight size={16} className="profile-row-chevron" />
    </Link>
  );
}

function SectionHead({ title, to }) { return <div className="section-head"><h2>{title}</h2><Link to={to}>Lihat Semua</Link></div> }
function HomePage() { const { products, news, profile, myNotifications } = useAppState(); const nameParts = (profile.name || 'Warga').split(' ').filter(Boolean); const firstPart = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : nameParts[0] || 'Warga'; const lastPart = nameParts.length > 1 ? nameParts[nameParts.length - 1] : ''; return <main className="screen home-screen"><div className="home-greeting"><div><small>Selamat datang,</small><h1>{firstPart}{lastPart ? <span> {lastPart}</span> : ''}</h1></div><Link to="/notifikasi" className="notification"><Bell size={19} />{(myNotifications || []).filter(n=>!n.read).length > 0 ? <i /> : null}</Link></div><section className="village-banner"><div className="banner-logo">M</div><div><small>DESA MLORAH</small><h2>Warga Mlorah, makin mudah<br />urus keperluan desa.</h2><Link className="banner-link" to="/tentang-desa">Jelajahi Desa <ChevronRight size={16} /></Link></div><div className="banner-shape" /></section><div className="dots"><i /><i /><i className="selected" /></div><section><h2 className="section-title">Layanan Untukmu</h2><div className="service-grid"><ServiceCard icon={FileText} title="Buat Surat" tint="#e5f8ed" to="/layanan" /><ServiceCard icon={PackageCheck} title="Cek Status Surat" tint="#fff0ea" to="/layanan/track" /><ServiceCard icon={CircleHelp} title="Bantuan" tint="#e8f8ee" to="/bantuan" /><ServiceCard icon={Phone} title="No. Telp Penting" tint="#fff2ed" to="/kontak" /></div></section><section className="program"><div><span>PROGRAM DESA</span><h2>Internet untuk<br />semua warga</h2><Link to="/bantuan">Daftar Sekarang</Link></div><div className="program-art">◌</div></section><SectionHead title="Produk Desa" to="/pasar" /><div className="home-products">{products.slice(0, 4).map(p => <ProductCard product={p} key={p.id} compact />)}</div><SectionHead title="Berita Untukmu" to="/berita" /><div className="news-list">{news.map(n => <NewsCard item={n} horizontal key={n.id} />)}</div></main>; }
function MarketPage() { const { products } = useAppState(); const [c, setC] = useState('Semua'), [q, setQ] = useState(''), [loc, setLoc] = useState('Semua lokasi'), [price, setPrice] = useState('Semua harga'); const list = products.filter(p => (c === 'Semua' || p.category === c) && (loc === 'Semua lokasi' || p.place === loc || p.place?.includes(loc)) && (price === 'Semua harga' || price === '≤ Rp50.000' ? p.amount <= 50000 : p.amount > 50000) && p.name.toLowerCase().includes(q.toLowerCase())); return <main className="screen market-screen"><Header title="e-Pasar Desa" /><Link to="/toko-saya/tambah" className="sell"><Store size={19} /> Mulai Berjualan</Link><div className="search-row"><div><Search size={20} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari produk..." /></div></div><div className="chips">{['Semua', 'Makanan', 'Pertanian', 'Kerajinan', 'Jasa'].map(x => <button onClick={() => setC(x)} className={x === c ? 'selected' : ''} key={x}>{x}</button>)}</div><div className="market-filters"><select value={loc} onChange={e => setLoc(e.target.value)}>{['Semua lokasi', 'Mlorah', 'Ngrandu', 'Sugihan', 'Tugu', 'Sugihwaras'].map(x => <option key={x}>{x}</option>)}</select><select value={price} onChange={e => setPrice(e.target.value)}>{['Semua harga', '≤ Rp50.000', '> Rp50.000'].map(x => <option key={x}>{x}</option>)}</select></div><div className="products-grid">{list.map(p => <ProductCard product={p} key={p.id} />)}</div>{!list.length && <p className="empty-products">Produk tidak ditemukan.</p>}</main>; }

import CompleteProfilePage from './CompleteProfilePage';

function NewsPage() { const { news } = useAppState(); return <main className="screen news-screen"><Header title="Berita Desa" /><div className="headline"><span>ARTIKEL DIGIDES</span><h1>Kabar terbaru dari<br /><b>Desa Mlorah</b></h1></div><div className="full-news">{news.map(n => <NewsCard item={n} key={n.id} />)}</div></main>
}

function AccountPage() {
  const { profile, currentUser, logoutUser } = useAppState();
  const go = useNavigate();
  const initials = (profile.name || 'Warga').split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    await logoutUser();
    go('/login', { replace: true });
  };

  return (
    <main className="screen account-screen">
      <Header title="Akun Saya" />
      <section className="account-card">
        {profile.photo ? <img src={profile.photo} alt={profile.name} className="avatar" style={{ objectFit: 'cover' }} /> : <div className="avatar">{initials}</div>}
        <div>
          <h2>{profile.name || 'Warga Desa'}</h2>
          <p>{profile.username ? `@${profile.username}` : (profile.email || profile.whatsapp || profile.address)}</p>
          <Link to="/profil">Lihat Profil</Link>
        </div>
      </section>
      <Link to="/tentang-desa" className="link-village">
        <span className="link-icon">⌂</span>
        <div>
          <h2>Profil Desa Mlorah</h2>
          <p>Kenali sejarah, visi, dan perangkat desa anda</p>
          <b>Selengkapnya</b>
        </div>
      </Link>
      <h2 className="group-title">Layanan Kependudukan</h2>
      <div className="profile-box">
        <ProfileSection icon={FileText} title="Biodata" subtitle="Lihat data kependudukan anda" to="/profil" />
        <ProfileSection icon={PackageCheck} title="Pelayanan Persuratan" subtitle="Buat permohonan surat ke desa" to="/layanan" />
        <ProfileSection icon={History} title="Riwayat Pengajuan" subtitle="Lihat status pengajuan surat anda" to="/layanan/riwayat" />
      </div>
      <h2 className="group-title">e-Pasar</h2>
      <div className="account-actions">
        <Link to="/toko-saya"><Store /><span>Toko Anda</span></Link>
        <Link to="/toko-saya/tambah"><ShoppingBag /><span>Jual Produk</span></Link>
        <Link to="/favorit"><Heart /><span>Favorit</span></Link>
      </div>
      <h2 className="group-title">Pengaturan Akun</h2>
      <div className="profile-box">
        <ProfileSection icon={Settings} title="Pengaturan" subtitle="Atur profil akun anda" to="/profil/edit" />
        <ProfileSection icon={Headphones} title="Pusat Bantuan" subtitle="Panduan dan kontak bantuan" to="/bantuan" />
        {currentUser && (
          <ProfileSection icon={LogOut} title="Keluar Akun" subtitle="Keluar dari akun Desa Mlorah" onClick={handleLogout} danger />
        )}
      </div>
    </main>
  );
}


// AuthGate: menampilkan loading saat sesi Supabase sedang diverifikasi,
// dan melakukan redirect otomatis setelah Google OAuth callback atau Login selesai.
function AuthGate({ children }) {
  const { authLoading, currentUser } = useAppState();
  const go = useNavigate();

  useEffect(() => {
    if (authLoading) return;

    const path = window.location.pathname;
    const isAdminRoute = path.startsWith('/admin');
    const isAdminLoginPage = path === '/admin/login';
    const isWargaLoginPage = path === '/login';
    const isCompleteProfilePage = path === '/lengkapi-profil';

    if (!currentUser) {
      // Belum login — redirect ke login yang sesuai
      if (isAdminRoute && !isAdminLoginPage) {
        go('/admin/login', { replace: true });
      } else if (!isAdminRoute && !isWargaLoginPage) {
        go('/login', { replace: true });
      }
      return;
    }

    const isAdmin = currentUser.role === 'admin' || currentUser.role === 'superadmin';

    // Jika profile belum lengkap, arahkan ke CompleteProfilePage
    // Kecuali sudah berada di sana atau di admin login (admin tidak perlu CompleteProfile)
    if (!currentUser.isProfileComplete && !isCompleteProfilePage && !isAdminLoginPage) {
      go('/lengkapi-profil', { replace: true });
      return;
    }

    // Baca intent redirect setelah OAuth (disimpan sebelum redirect ke Google)
    const redirectAfter = sessionStorage.getItem('auth_redirect_after');

    // Handle setelah OAuth callback: URL biasanya '/' (origin)
    // atau setelah login form: bisa dari /login atau /admin/login
    if (redirectAfter) {
      sessionStorage.removeItem('auth_redirect_after');
      // Verifikasi intent: jika ingin ke /admin, pastikan user memang admin
      if (redirectAfter === '/admin' || redirectAfter.startsWith('/admin')) {
        if (isAdmin) {
          go('/admin', { replace: true });
        } else {
          // Warga mencoba login di /admin/login → tolak, arahkan ke /login + pesan
          go('/login?denied=1', { replace: true });
        }
      } else {
        go(redirectAfter, { replace: true });
      }
      return;
    }

    // Jika sedang di halaman login setelah session aktif → redirect ke tujuan yang benar
    if (isWargaLoginPage || isAdminLoginPage) {
      if (currentUser.isProfileComplete) {
        if (isAdmin) {
          go('/admin', { replace: true });
        } else {
          go('/', { replace: true });
        }
      }
      return;
    }

    // Warga yang mencoba akses /admin/* → redirect ke /admin/login
    if (isAdminRoute && !isAdminLoginPage && !isAdmin) {
      go('/admin/login', { replace: true });
      return;
    }
  }, [authLoading, currentUser, go]);

  if (authLoading) {
    return (
      <div className="app-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100dvh' }}>
        <div style={{ textAlign: 'center', color: '#78867e' }}>
          <div style={{ width: 36, height: 36, border: '3px solid #e0ebe5', borderTopColor: '#00a959', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
          <p style={{ fontSize: 13 }}>Memuat sesi...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    const path = window.location.pathname;
    const isAdminLoginPage = path === '/admin/login';
    const isWargaLoginPage = path === '/login';
    if (!isWargaLoginPage && !isAdminLoginPage) {
      return (
        <div className="app-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100dvh' }}>
          <div style={{ textAlign: 'center', color: '#78867e' }}>
            <div style={{ width: 36, height: 36, border: '3px solid #e0ebe5', borderTopColor: '#00a959', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
            <p style={{ fontSize: 13 }}>Mengarahkan ke halaman login...</p>
          </div>
        </div>
      );
    }
  }

  return children;
}


function App() { return <div className="app-shell"><AuthGate><Routes><Route path="/" element={<HomePage />} /><Route path="/login" element={<WargaLoginPage />} /><Route path="/admin/login" element={<AdminLoginPage />} /><Route path="/admin" element={<AdminDashboardPage />} /><Route path="/admin/surat" element={<AdminDashboardPage />} /><Route path="/admin/berita" element={<AdminDashboardPage />} /><Route path="/admin/umkm" element={<AdminDashboardPage />} /><Route path="/admin/pengguna" element={<AdminDashboardPage />} /><Route path="/admin/akun" element={<AdminDashboardPage />} /><Route path="/notifikasi" element={<NotificationPage />} /><Route path="/layanan" element={<ServicePage />} /><Route path="/layanan/form/:serviceId" element={<ServiceForm />} /><Route path="/layanan/track" element={<TrackingPage />} /><Route path="/layanan/riwayat" element={<TrackingPage history />} /><Route path="/profil" element={<ProfilePage />} /><Route path="/profil/edit" element={<EditProfilePage />} /><Route path="/lengkapi-profil" element={<CompleteProfilePage />} /><Route path="/favorit" element={<FavoritesPage />} /><Route path="/toko/:sellerId" element={<SellerStorePage />} /><Route path="/toko-saya" element={<MyStorePage />} /><Route path="/toko-saya/tambah" element={<AddProductPage />} /><Route path="/bantuan" element={<HelpPage />} /><Route path="/kontak" element={<ContactPage />} /><Route path="/tentang-desa" element={<VillageProfilePage />} /><Route path="/profil-desa" element={<VillageProfilePage />} /><Route path="/pasar" element={<MarketPage />} /><Route path="/pasar/:productId" element={<ProductDetail />} /><Route path="/berita" element={<NewsPage />} /><Route path="/berita/:newsId" element={<NewsDetail />} /><Route path="/akun" element={<AccountPage />} /><Route path="*" element={<HomePage />} /></Routes><BottomNavigation /></AuthGate></div> }

createRoot(document.getElementById('root')).render(<BrowserRouter><AppStateProvider><App /></AppStateProvider></BrowserRouter>);
