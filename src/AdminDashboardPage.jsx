import React,{useEffect,useState,useMemo}from'react';
import{Bell,FileText,Home,Newspaper,Package,UserRound,ChevronRight,Store,Users,Calendar,BarChart3,MapPin,UserCheck,Filter,ExternalLink,Loader2}from'lucide-react';
import{NavLink,useLocation,useNavigate}from'react-router-dom';
import{useAppState}from'./AppState';
import AdminNewsManager from'./AdminNewsManager';
import AdminUserManager from'./AdminUserManager';
import { createAttachmentSignedUrl } from './lib/storage';

const nav=[['/admin',Home,'Dashboard'],['/admin/surat',FileText,'Surat'],['/admin/berita',Newspaper,'Berita'],['/admin/umkm',Package,'UMKM'],['/admin/pengguna',Users,'Pengguna'],['/admin/akun',UserRound,'Akun']];

const INDO_MONTHS = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
const MASTER_DUSUN = ['Mlorah', 'Ngrandu', 'Sugihan', 'Tugu', 'Sugihwaras'];

function parseIndoDate(dateStr) {
  if (!dateStr) return new Date();
  const str = String(dateStr).trim().toLowerCase();
  const parts = str.split(/[\s-]+/);
  if (parts.length >= 3) {
    const day = parseInt(parts[0], 10) || 1;
    let monthIdx = INDO_MONTHS.indexOf(parts[1]);
    if (monthIdx === -1) monthIdx = new Date().getMonth();
    const year = parseInt(parts[2], 10) || new Date().getFullYear();
    return new Date(year, monthIdx, day);
  }
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default function AdminDashboardPage(){
  const go=useNavigate(),location=useLocation();
  const{currentUser,logoutUser,applications,updateApplicationStatus,updateApplicationNote,notifications,markRead}=useAppState();
  const[selectedId,setSelectedId]=useState(null);
  const[showNotif,setShowNotif]=useState(false);

  // Akses admin berdasarkan Supabase session murni — TIDAK menggunakan localStorage
  // Ini mencegah manipulasi akses dengan mengubah nilai localStorage secara manual
  const effectiveRole = currentUser?.role;
  const hasAdminAccess = effectiveRole === 'admin' || effectiveRole === 'superadmin';

  const currentSelected = applications.find(a=>a.id===selectedId) || null;

  const adminNotifs=notifications.filter(n=>n.for==='admin');
  const hasUnreadAdmin=adminNotifs.some(n=>!n.read);

  useEffect(()=>{
    if(!hasAdminAccess){
      go('/admin/login',{replace:true});
    }
  },[hasAdminAccess,go]);

  if(!hasAdminAccess)return null;

  const page=location.pathname.split('/')[2]||'dashboard';
  const titles={dashboard:'Dashboard Admin',surat:'Kelola Surat',berita:'Kelola Berita',umkm:'Kelola UMKM',pengguna:'Kelola Pengguna',akun:'Akun Admin'};

  const handleLogout = () => {
    // logoutUser sudah membersihkan state dan localStorage keys
    logoutUser();
    go('/admin/login', { replace: true });
  };

  return <main className="admin-mobile"><header className="admin-mobile-header"><div className="admin-mini-logo">M</div><div><small>DESA MLORAH</small><h1>{titles[page]}</h1></div><button style={{position:'relative'}} onClick={()=>setShowNotif(v=>!v)}><Bell size={19}/>{hasUnreadAdmin ? <i/> : null}</button></header>
    {showNotif&&<AdminNotifPanel notifs={adminNotifs} markRead={markRead} go={go} close={()=>setShowNotif(false)}/>}
    <section className="admin-mobile-content">{page==='surat'?<ManageLetters applications={applications} selected={currentSelected} setSelected={item=>setSelectedId(item?.id||null)} updateStatus={updateApplicationStatus} updateNote={updateApplicationNote}/>:page==='dashboard'?<Dashboard adminNotifs={adminNotifs} markRead={markRead} go={go}/>:page==='berita'?<AdminNewsManager/>:page==='umkm'?<AdminProductManager/>:page==='pengguna'?<AdminUserManager/>:page==='akun'?<AdminAccount logout={handleLogout}/>:<Placeholder type={page}/>}</section>
    <nav className="admin-bottom-nav">{nav.map(([to,Icon,label])=><NavLink to={to} end={to==='/admin'} key={to}><span><Icon size={20}/></span><small>{label}</small></NavLink>)}</nav>
  </main>
}

function AdminNotifPanel({notifs,markRead,go,close}){
  const adminDestByType={surat:'/admin/surat',umkm:'/admin/umkm'};
  function handleItem(item){
    markRead(item.id);
    const dest=adminDestByType[item.type];
    if(dest)go(dest);
    close();
  }
  return <div className="admin-notif-panel"><div className="admin-notif-panel-head"><strong>Notifikasi Admin</strong><button onClick={close}>✕</button></div>{notifs.length?notifs.slice(0,10).map(item=><div key={item.id} className={'admin-notif-item'+(item.read?'':' unread')} onClick={()=>handleItem(item)} role="button" tabIndex={0} onKeyDown={e=>e.key==='Enter'&&handleItem(item)}><span>{item.type==='surat'?<FileText size={18} color="#00a959"/>:<Store size={18} color="#00a959"/>}</span><div><small>{item.title} · {item.time}</small><p>{item.text}</p></div>{!item.read&&<i/>}</div>):<p style={{fontSize:11,color:'#829087',margin:'6px 8px'}}>Belum ada notifikasi masuk.</p>}</div>
}

function Dashboard({adminNotifs=[],markRead,go}){
  const { users = [], applications = [], allProducts = [] } = useAppState();
  const [period, setPeriod] = useState('Bulan ini');

  const adminDestByType={surat:'/admin/surat',umkm:'/admin/umkm'};

  function handleItem(item){
    markRead(item.id);
    const dest=adminDestByType[item.type];
    if(dest)go(dest);
  }

  // Filter helper for dates
  const isMatchPeriod = (dateStr) => {
    if (!dateStr) return true;
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const d = parseIndoDate(dateStr);

    if (period === 'Bulan ini') {
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    } else if (period === '3 bulan terakhir') {
      const diffMonths = (currentYear - d.getFullYear()) * 12 + (currentMonth - d.getMonth());
      return diffMonths >= 0 && diffMonths < 3;
    } else if (period === '6 bulan terakhir') {
      const diffMonths = (currentYear - d.getFullYear()) * 12 + (currentMonth - d.getMonth());
      return diffMonths >= 0 && diffMonths < 6;
    } else if (period === 'Tahun ini') {
      return d.getFullYear() === currentYear;
    }
    return true;
  };

  // Filtered Datasets
  const filteredUsers = useMemo(() => users.filter(u => isMatchPeriod(u.joinedAt)), [users, period]);
  const filteredApps = useMemo(() => applications.filter(a => isMatchPeriod(a.date)), [applications, period]);
  const filteredProducts = useMemo(() => allProducts.filter(p => isMatchPeriod(p.date)), [allProducts, period]);

  // General User Statistics
  const totalUsers = users.length;
  const totalWarga = users.filter(u => u.role === 'warga' || !u.role).length;
  const totalAdmin = users.filter(u => u.role === 'admin' || u.role === 'superadmin').length;
  const newWargaPeriod = filteredUsers.filter(u => u.role === 'warga' || !u.role).length;
  const activeUsers = users.filter(u => u.isProfileComplete || u.role === 'warga').length;

  // Letter Statistics
  const totalSurat = filteredApps.length;
  const suratMenunggu = filteredApps.filter(a => a.status === 'Menunggu').length;
  const suratDiproses = filteredApps.filter(a => a.status === 'Diproses').length;
  const suratDisetujui = filteredApps.filter(a => a.status === 'Disetujui').length;
  const suratDitolak = filteredApps.filter(a => a.status === 'Ditolak').length;

  // UMKM Statistics
  const totalUmkm = filteredProducts.length;
  const umkmMenunggu = filteredProducts.filter(p => p.status === 'Menunggu').length;
  const umkmDisetujui = filteredProducts.filter(p => !p.status || p.status === 'Disetujui').length;
  const umkmDitolak = filteredProducts.filter(p => p.status === 'Ditolak').length;

  // Recap per Dusun
  const dusunStats = useMemo(() => {
    return MASTER_DUSUN.map(dusunName => {
      const count = users.filter(u => {
        const uDusun = (u.dusun || '').toLowerCase();
        return uDusun.includes(dusunName.toLowerCase());
      }).length;
      return { dusun: dusunName, count };
    });
  }, [users]);

  const maxDusunCount = Math.max(...dusunStats.map(d => d.count), 1);

  // Monthly Recap
  const monthlyRecap = useMemo(() => {
    const monthMap = {};
    const addVal = (dateStr, type) => {
      const d = parseIndoDate(dateStr);
      const mIdx = d.getMonth();
      const yr = d.getFullYear();
      const mName = INDO_MONTHS[mIdx].charAt(0).toUpperCase() + INDO_MONTHS[mIdx].slice(1);
      const key = `${mName} ${yr}`;
      const sortKey = `${yr}-${String(mIdx + 1).padStart(2, '0')}`;

      if (!monthMap[key]) {
        monthMap[key] = { name: key, sortKey, warga: 0, surat: 0, umkm: 0 };
      }
      monthMap[key][type] += 1;
    };

    users.forEach(u => addVal(u.joinedAt || '01 Agustus 2026', 'warga'));
    applications.forEach(a => addVal(a.date || '01 Agustus 2026', 'surat'));
    allProducts.forEach(p => addVal(p.date || '01 Agustus 2026', 'umkm'));

    const sorted = Object.values(monthMap).sort((a, b) => b.sortKey.localeCompare(a.sortKey));
    return sorted.length > 0 ? sorted.slice(0, 5) : [
      { name: 'Agustus 2026', warga: users.length, surat: applications.length, umkm: allProducts.length }
    ];
  }, [users, applications, allProducts]);

  return (
    <>
      {/* Banner */}
      <section className="admin-mobile-banner" style={{ marginBottom: 14 }}>
        <span>MODUL STATISTIK DESA</span>
        <h2>Halo, Admin Desa</h2>
        <p>Ringkasan data real-time kependudukan & layanan Desa Mlorah.</p>
      </section>

      {/* Filter Periode */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 8, fontSize: 11, fontWeight: 700, color: '#00a959' }}>
          <Filter size={13} /> Filter Periode Statistik:
        </div>
        <div className="chips" style={{ margin: 0 }}>
          {['Bulan ini', '3 bulan terakhir', '6 bulan terakhir', 'Tahun ini'].map(p => (
            <button key={p} onClick={() => setPeriod(p)} className={period === p ? 'selected' : ''}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* General User Stats */}
      <section className="admin-mobile-stats" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 14 }}>
        <article>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#7f8c84' }}>
            <Users size={15} color="#00a959" />
            <small style={{ fontSize: 10 }}>Total Pengguna</small>
          </div>
          <strong style={{ fontSize: 20 }}>{totalUsers}</strong>
          <span style={{ fontSize: 9, color: '#7f8c84', display: 'block', marginTop: 2 }}>
            {totalWarga} Warga · {totalAdmin} Admin
          </span>
        </article>

        <article>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#7f8c84' }}>
            <UserCheck size={15} color="#00a959" />
            <small style={{ fontSize: 10 }}>Pengguna Aktif</small>
          </div>
          <strong style={{ fontSize: 20 }}>{activeUsers}</strong>
          <span style={{ fontSize: 9, color: '#00a959', display: 'block', marginTop: 2 }}>
            +{newWargaPeriod} warga baru ({period.toLowerCase()})
          </span>
        </article>
      </section>

      {/* Pengajuan Surat Stats */}
      <section className="admin-mobile-card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
            <FileText size={16} color="#00a959" /> Ringkasan Surat ({period})
          </h2>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#00a959', background: '#e6f8ed', padding: '3px 8px', borderRadius: 8 }}>
            Total {totalSurat}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, textAlign: 'center' }}>
          <div style={{ background: '#fff5e0', padding: '8px 4px', borderRadius: 10 }}>
            <small style={{ fontSize: 9, color: '#9b7100', display: 'block' }}>Menunggu</small>
            <strong style={{ fontSize: 15, color: '#9b7100' }}>{suratMenunggu}</strong>
          </div>
          <div style={{ background: '#e8f2ff', padding: '8px 4px', borderRadius: 10 }}>
            <small style={{ fontSize: 9, color: '#3174b8', display: 'block' }}>Diproses</small>
            <strong style={{ fontSize: 15, color: '#3174b8' }}>{suratDiproses}</strong>
          </div>
          <div style={{ background: '#e3f8eb', padding: '8px 4px', borderRadius: 10 }}>
            <small style={{ fontSize: 9, color: '#009b51', display: 'block' }}>Disetujui</small>
            <strong style={{ fontSize: 15, color: '#009b51' }}>{suratDisetujui}</strong>
          </div>
          <div style={{ background: '#fff0ef', padding: '8px 4px', borderRadius: 10 }}>
            <small style={{ fontSize: 9, color: '#d45e56', display: 'block' }}>Ditolak</small>
            <strong style={{ fontSize: 15, color: '#d45e56' }}>{suratDitolak}</strong>
          </div>
        </div>
      </section>

      {/* Produk UMKM Stats */}
      <section className="admin-mobile-card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
            <Store size={16} color="#00a959" /> Ringkasan UMKM ({period})
          </h2>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#00a959', background: '#e6f8ed', padding: '3px 8px', borderRadius: 8 }}>
            Total {totalUmkm}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
          <div style={{ background: '#fff5e0', padding: '8px 4px', borderRadius: 10 }}>
            <small style={{ fontSize: 9, color: '#9b7100', display: 'block' }}>Menunggu</small>
            <strong style={{ fontSize: 15, color: '#9b7100' }}>{umkmMenunggu}</strong>
          </div>
          <div style={{ background: '#e3f8eb', padding: '8px 4px', borderRadius: 10 }}>
            <small style={{ fontSize: 9, color: '#009b51', display: 'block' }}>Disetujui</small>
            <strong style={{ fontSize: 15, color: '#009b51' }}>{umkmDisetujui}</strong>
          </div>
          <div style={{ background: '#fff0ef', padding: '8px 4px', borderRadius: 10 }}>
            <small style={{ fontSize: 9, color: '#d45e56', display: 'block' }}>Ditolak</small>
            <strong style={{ fontSize: 15, color: '#d45e56' }}>{umkmDitolak}</strong>
          </div>
        </div>
      </section>

      {/* Rekap Warga Per Dusun */}
      <section className="admin-mobile-card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14 }}>Rekap Warga Per Dusun</h2>
          <small style={{ color: '#00a959', fontWeight: 'bold', fontSize: 10 }}>Master Dusun Resmi</small>
        </div>
        <div style={{ display: 'grid', gap: 9 }}>
          {dusunStats.map(({ dusun, count }) => {
            const pct = maxDusunCount > 0 ? Math.round((count / maxDusunCount) * 100) : 0;
            return (
              <div key={dusun} style={{ background: '#f8faf8', padding: '9px 11px', borderRadius: 10, border: '1px solid #edf2ee' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 5 }}>
                  <span style={{ fontWeight: 600, color: '#2d3a33', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={12} color="#00a959" /> {dusun}
                  </span>
                  <strong style={{ color: '#00a959' }}>{count} Warga</strong>
                </div>
                <div style={{ height: 6, background: '#e4eee7', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.max(pct, count > 0 ? 10 : 0)}%`, background: 'linear-gradient(90deg, #00a959, #00d270)', borderRadius: 3, transition: 'width 0.3s' }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rekap Bulanan */}
      <section className="admin-mobile-card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
            <Calendar size={16} color="#00a959" /> Rekap Bulanan
          </h2>
          <small style={{ color: '#829087', fontSize: 9 }}>Warga · Surat · UMKM</small>
        </div>
        <div style={{ display: 'grid', gap: 7 }}>
          {monthlyRecap.map(m => (
            <div key={m.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', background: '#f8faf8', borderRadius: 9, border: '1px solid #edf2ee' }}>
              <strong style={{ color: '#2d3a33', fontSize: 11 }}>{m.name}</strong>
              <div style={{ display: 'flex', gap: 8, fontSize: 10 }}>
                <span style={{ color: '#00a959', fontWeight: 600 }}>+{m.warga} Warga</span>
                <span style={{ color: '#3174b8', fontWeight: 600 }}>{m.surat} Surat</span>
                <span style={{ color: '#9b7100', fontWeight: 600 }}>{m.umkm} UMKM</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Notifications */}
      <section className="admin-mobile-card">
        <h2>Notifikasi Masuk (Warga)</h2>
        {adminNotifs.length ? (
          adminNotifs.slice(0, 5).map(item => (
            <div className={'admin-notif-item' + (item.read ? '' : ' unread')} key={item.id} onClick={() => handleItem(item)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && handleItem(item)}>
              <span>{item.type === 'surat' ? <FileText size={18} color="#00a959" /> : <Store size={18} color="#00a959" />}</span>
              <div>
                <small>{item.title} · {item.time}</small>
                <p>{item.text}</p>
              </div>
              {!item.read && <i />}
            </div>
          ))
        ) : (
          <p style={{ fontSize: 11, color: '#829087', margin: '6px 0 0' }}>Belum ada pengajuan baru dari warga.</p>
        )}
      </section>
    </>
  );
}

function ManageLetters({applications,selected,setSelected,updateStatus,updateNote}){
  return <section className="letter-management admin-letter-mobile"><div className="admin-mobile-section-head"><div><h2>Pengajuan Surat</h2><p>{applications.length} pengajuan warga</p></div></div>{applications.length?<div className="letter-list">{applications.map(item=><button key={item.id} className={'letter-row '+(selected?.id===item.id?'selected':'')} onClick={()=>setSelected(selected?.id===item.id?null:item)}><span><FileText size={20}/></span><div><strong>{item.service}</strong><small>{item.id} · {item.applicant}</small><em>{item.date}</em></div><b className={`status-${item.status.toLowerCase()}`}>{item.status}</b><ChevronRight size={18}/></button>)}</div>:<div className="admin-empty"><FileText size={29}/><p>Belum ada pengajuan surat.</p></div>}{selected&&<ApplicationDetail item={selected} close={()=>setSelected(null)} updateStatus={updateStatus} updateNote={updateNote}/>}</section>
}

function ApplicationDetail({item,close,updateStatus,updateNote}){
  const [st, setSt] = useState(item.status);
  const [note, setNote] = useState(item.adminNote || '');
  const [att, setAtt] = useState(item.attachment || '');
  const [saved, setSaved] = useState(false);
  const [openingAtt, setOpeningAtt] = useState(false);

  useEffect(() => {
    setSt(item.status);
    setNote(item.adminNote || '');
    setAtt(item.attachment || '');
    setSaved(false);
  }, [item.id, item.status, item.adminNote, item.attachment]);

  const handleSave = () => {
    let changed = false;
    if (st !== item.status) {
      updateStatus(item.id, st);
      changed = true;
    }
    if (note !== item.adminNote || att !== item.attachment) {
      updateNote(item.id, note, att);
      changed = true;
    }
    if (!changed && (note.trim() || st)) {
      updateStatus(item.id, st);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleOpenAttachment = async (path) => {
    if (!path) return;
    if (path.startsWith('http://') || path.startsWith('https://')) {
      window.open(path, '_blank');
      return;
    }
    try {
      setOpeningAtt(true);
      const signedUrl = await createAttachmentSignedUrl(path, 300);
      window.open(signedUrl, '_blank');
    } catch (err) {
      console.error('[AdminDashboard] Error opening attachment:', err);
      alert('Gagal membuka lampiran surat. Silakan coba lagi.');
    } finally {
      setOpeningAtt(false);
    }
  };

  return <section className="letter-detail">
    <div className="letter-detail-title"><div><small>DETAIL PENGAJUAN</small><h2>{item.id}</h2></div><button className="admin-back" onClick={close}>Tutup</button></div>
    <div className="letter-grid"><Info label="Jenis Surat" value={item.service}/><Info label="Pemohon" value={item.applicant}/><Info label="Tanggal" value={item.date}/><label><span>Status</span><select value={st} onChange={e=>setSt(e.target.value)}>{['Menunggu','Diproses','Disetujui','Ditolak'].map(s=><option key={s}>{s}</option>)}</select></label></div>
    
    {item.attachment ? (
      <div className="admin-attachment-box" style={{ margin: '12px 0', padding: '12px 16px', backgroundColor: '#f4f8f5', borderRadius: '10px', border: '1px solid #d1e2d7', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <strong style={{ fontSize: '13px', color: '#1a231e', display: 'block' }}>Dokumen Lampiran Warga</strong>
          <small style={{ fontSize: '11px', color: '#66786d' }}>
            {item.attachment.startsWith('http') ? 'External Link' : item.attachment}
          </small>
        </div>
        <button
          type="button"
          onClick={() => handleOpenAttachment(item.attachment)}
          disabled={openingAtt}
          style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 600, color: '#00a959', backgroundColor: '#ffffff', border: '1px solid #00a959', borderRadius: '8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          {openingAtt ? <Loader2 className="animate-spin" size={14} /> : <ExternalLink size={14} />}
          {openingAtt ? 'Membuka...' : 'Buka Lampiran'}
        </button>
      </div>
    ) : (
      <div className="admin-attachment-box" style={{ margin: '12px 0', padding: '10px 14px', backgroundColor: '#f8faf9', borderRadius: '10px', border: '1px border #e0e8e3' }}>
        <small style={{ fontSize: '12px', color: '#7a8c81' }}>Tidak ada dokumen lampiran yang diunggah warga.</small>
      </div>
    )}

    <div className="admin-note-field-wrap">
      <label className="form-field">
        <span>Catatan untuk warga</span>
        <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Contoh: Surat selesai dibuat, silakan datang ke kantor desa..."/>
      </label>
      <label className="form-field">
        <span>Tautan / Lampiran Hasil Dokumen (Opsional)</span>
        <input type="url" value={att} onChange={e=>setAtt(e.target.value)} placeholder="https://..."/>
      </label>

      <button className={'btn-save-admin '+(saved?'saved':'')} onClick={handleSave}>
        {saved ? '✓ Perubahan Disimpan' : 'Simpan Perubahan & Kirim Notifikasi'}
      </button>
    </div>

    <h3>Data Isian Form</h3>
    <div className="application-data">{Object.entries(item.data||{}).map(([key,value])=><div key={key}><small>{key.replace(/([A-Z])/g,' $1')}</small><strong>{value||'-'}</strong></div>)}</div>
  </section>
}

function Info({label,value}){return <div><span>{label}</span><strong>{value}</strong></div>}

function Placeholder({type}){const label=type==='berita'?'Kelola Berita':'Kelola UMKM';return <section className="admin-mobile-card admin-placeholder"><Newspaper size={28}/><h2>{label}</h2><p>Modul admin ini siap dikembangkan dari dashboard yang sama.</p></section>}

function AdminAccount({logout}){
  return <section className="admin-account-page">
    <div className="admin-mobile-section-head">
      <div><h2>Akun Admin</h2><p>Pengaturan dan keluar sesi admin</p></div>
    </div>
    <div className="admin-card">
      <p style={{marginBottom:16,fontSize:14,color:'#4b5563'}}>Anda masuk sebagai perangkat/pengelola Desa Mlorah.</p>
      <button onClick={logout} style={{padding:'10px 16px',borderRadius:8,border:'none',background:'#ef4444',color:'#fff',fontWeight:600,cursor:'pointer'}}>Logout Admin</button>
    </div>
  </section>;
}

function AdminProductManager(){
  const{allProducts,updateProductStatus}=useAppState();
  const[tab,setTab]=useState('Semua');
  const[selected,setSelected]=useState(null);
  const[approvingId,setApprovingId]=useState(null);
  const[rejectingId,setRejectingId]=useState(null);
  const[actionError,setActionError]=useState('');

  const list=allProducts.filter(p=>{
    const st=p.status||'Disetujui';
    if(tab==='Semua')return true;
    return st===tab;
  });

  return <section className="admin-product-mgr">
    <div className="admin-mobile-section-head">
      <div><h2>Kelola Produk UMKM</h2><p>{allProducts.length} produk terdaftar warga</p></div>
    </div>

    <div className="chips admin-chips">
      {['Semua','Menunggu','Disetujui','Ditolak'].map(t=>(
        <button key={t} onClick={()=>setTab(t)} className={tab===t?'selected':''}>{t}</button>
      ))}
    </div>

    {actionError && (
      <p style={{ padding: '8px 12px', background: '#fff5f5', color: '#dc2626', borderRadius: '8px', fontSize: '13px', marginBottom: '12px', textAlign: 'center' }}>
        {actionError}
      </p>
    )}

    {list.length?<div className="admin-product-list">
      {list.map(p=>{
        const st=p.status||'Disetujui';
        const isApproved = st === 'Disetujui';
        const isApproving = approvingId === p.id;

        return <article key={p.id} className="admin-product-card">
          <img src={p.image} alt={p.name} className="admin-product-img"/>
          <div className="admin-product-info">
            <div className="admin-product-head">
              <span className={`product-status-badge status-${st.toLowerCase()}`}>{st}</span>
              <small>{p.category}</small>
            </div>
            <h3>{p.name}</h3>
            <strong className="admin-product-price">{p.price}</strong>
            <p className="admin-product-seller">{p.seller} · {p.place}</p>
            
            <div className="admin-product-actions">
              <button
                className="btn-approve"
                disabled={isApproved || isApproving}
                style={{ opacity: (isApproved || isApproving) ? 0.6 : 1, cursor: (isApproved || isApproving) ? 'not-allowed' : 'pointer' }}
                onClick={async () => {
                  setApprovingId(p.id);
                  setActionError('');
                  try {
                    await updateProductStatus(p.id, 'Disetujui');
                  } catch (err) {
                    console.error('[AdminProductManager] Approve error:', err);
                    setActionError('Gagal menyetujui produk. Silakan coba lagi.');
                  } finally {
                    setApprovingId(null);
                  }
                }}
              >
                {isApproving ? 'Menyetujui...' : isApproved ? '✓ Disetujui' : '✓ Setujui'}
              </button>
              <button className="btn-reject" onClick={()=>setSelected(selected?.id===p.id?null:{...p,adminNote:p.adminNote||''})}>✕ Tolak / Catatan</button>
            </div>
          </div>

          {selected?.id===p.id&&(
            <div className="admin-product-note-editor">
              <label className="form-field">
                <span>Catatan / Alasan Penolakan untuk Penjual</span>
                <textarea value={selected.adminNote||''} onChange={e=>{
                  const val=e.target.value;
                  setSelected({...selected,adminNote:val});
                }} placeholder="Contoh: Foto produk kurang jelas, mohon ganti dengan foto produk asli..."/>
              </label>
              <div className="note-action-btns">
                <button
                  className="btn-reject-confirm"
                  disabled={rejectingId === p.id}
                  onClick={async () => {
                    setRejectingId(p.id);
                    setActionError('');
                    try {
                      await updateProductStatus(p.id, 'Ditolak', selected.adminNote || 'Produk tidak memenuhi syarat.');
                      setSelected(null);
                    } catch (err) {
                      console.error('[AdminProductManager] Reject error:', err);
                      setActionError('Gagal menolak produk. Silakan coba lagi.');
                    } finally {
                      setRejectingId(null);
                    }
                  }}
                >
                  {rejectingId === p.id ? 'Memproses...' : 'Konfirmasi Tolak'}
                </button>
                <button className="btn-close-note" onClick={()=>setSelected(null)}>Tutup</button>
              </div>
            </div>
          )}
        </article>;
      })}
    </div>:<div className="admin-empty"><p>Tidak ada produk dalam kategori ini.</p></div>}
  </section>;
}
