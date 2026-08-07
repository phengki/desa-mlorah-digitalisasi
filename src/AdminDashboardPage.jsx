import React,{useEffect,useState}from'react';
import{Bell,FileText,Home,Newspaper,Package,UserRound,ChevronRight,Store,Users}from'lucide-react';
import{NavLink,useLocation,useNavigate}from'react-router-dom';
import{useAppState}from'./AppState';
import AdminNewsManager from'./AdminNewsManager';
import AdminUserManager from'./AdminUserManager';

const nav=[['/admin',Home,'Dashboard'],['/admin/surat',FileText,'Surat'],['/admin/berita',Newspaper,'Berita'],['/admin/umkm',Package,'UMKM'],['/admin/pengguna',Users,'Pengguna'],['/admin/akun',UserRound,'Akun']];
const stats=[['Pengajuan Surat','24'],['Produk UMKM','18'],['Berita Desa','12'],['Pengguna Warga','1.248']];

export default function AdminDashboardPage(){
  const go=useNavigate(),location=useLocation();
  const{applications,updateApplicationStatus,updateApplicationNote,notifications,markRead}=useAppState();
  const[selected,setSelected]=useState(null);
  const[showNotif,setShowNotif]=useState(false);

  const adminNotifs=notifications.filter(n=>n.for==='admin');
  const hasUnreadAdmin=adminNotifs.some(n=>!n.read);

  useEffect(()=>{if(localStorage.getItem('desa-admin-session')!=='true')go('/admin/login',{replace:true})},[go]);
  if(localStorage.getItem('desa-admin-session')!=='true')return null;

  const page=location.pathname.split('/')[2]||'dashboard';
  const titles={dashboard:'Dashboard Admin',surat:'Kelola Surat',berita:'Kelola Berita',umkm:'Kelola UMKM',pengguna:'Kelola Pengguna',akun:'Akun Admin'};

  return <main className="admin-mobile"><header className="admin-mobile-header"><div className="admin-mini-logo">M</div><div><small>DESA MLORAH</small><h1>{titles[page]}</h1></div><button style={{position:'relative'}} onClick={()=>setShowNotif(v=>!v)}><Bell size={19}/>{hasUnreadAdmin ? <i/> : null}</button></header>
    {showNotif&&<AdminNotifPanel notifs={adminNotifs} markRead={markRead} go={go} close={()=>setShowNotif(false)}/>}
    <section className="admin-mobile-content">{page==='surat'?<ManageLetters applications={applications} selected={selected} setSelected={setSelected} updateStatus={updateApplicationStatus} updateNote={updateApplicationNote}/>:page==='dashboard'?<Dashboard adminNotifs={adminNotifs} markRead={markRead} go={go}/>:page==='berita'?<AdminNewsManager/>:page==='umkm'?<AdminProductManager/>:page==='pengguna'?<AdminUserManager/>:page==='akun'?<AdminAccount logout={()=>{localStorage.removeItem('desa-admin-session');go('/admin/login',{replace:true})}}/>:<Placeholder type={page}/>}</section>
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
  const adminDestByType={surat:'/admin/surat',umkm:'/admin/umkm'};
  function handleItem(item){
    markRead(item.id);
    const dest=adminDestByType[item.type];
    if(dest)go(dest);
  }
  return <><section className="admin-mobile-banner"><span>DASHBOARD DESA</span><h2>Halo, Admin Desa</h2><p>Ringkasan layanan Desa Mlorah hari ini.</p></section><section className="admin-mobile-stats">{stats.map(([label,value])=><article key={label}><small>{label}</small><strong>{value}</strong></article>)}</section><section className="admin-mobile-card"><h2>Notifikasi Masuk (Warga)</h2>{adminNotifs.length?adminNotifs.slice(0,5).map(item=><div className={'admin-notif-item'+(item.read?'':' unread')} key={item.id} onClick={()=>handleItem(item)} role="button" tabIndex={0} onKeyDown={e=>e.key==='Enter'&&handleItem(item)}><span>{item.type==='surat'?<FileText size={18} color="#00a959"/>:<Store size={18} color="#00a959"/>}</span><div><small>{item.title} · {item.time}</small><p>{item.text}</p></div>{!item.read&&<i/>}</div>):<p style={{fontSize:11,color:'#829087',margin:'6px 0 0'}}>Belum ada pengajuan baru dari warga.</p>}</section></>
}

function ManageLetters({applications,selected,setSelected,updateStatus,updateNote}){
  return <section className="letter-management admin-letter-mobile"><div className="admin-mobile-section-head"><div><h2>Pengajuan Surat</h2><p>{applications.length} pengajuan warga</p></div></div>{applications.length?<div className="letter-list">{applications.map(item=><button key={item.id} className={'letter-row '+(selected?.id===item.id?'selected':'')} onClick={()=>setSelected(selected?.id===item.id?null:item)}><span><FileText size={20}/></span><div><strong>{item.service}</strong><small>{item.id} · {item.applicant}</small><em>{item.date}</em></div><b className={`status-${item.status.toLowerCase()}`}>{item.status}</b><ChevronRight size={18}/></button>)}</div>:<div className="admin-empty"><FileText size={29}/><p>Belum ada pengajuan surat.</p></div>}{selected&&<ApplicationDetail item={selected} close={()=>setSelected(null)} updateStatus={updateStatus} updateNote={updateNote}/>}</section>
}

function ApplicationDetail({item,close,updateStatus,updateNote}){
  const [st, setSt] = useState(item.status);
  const [note, setNote] = useState(item.adminNote || '');
  const [att, setAtt] = useState(item.attachment || '');
  const [saved, setSaved] = useState(false);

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
      // Force submit if status/note present to confirm
      updateStatus(item.id, st);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return <section className="letter-detail">
    <div className="letter-detail-title"><div><small>DETAIL PENGAJUAN</small><h2>{item.id}</h2></div><button className="admin-back" onClick={close}>Tutup</button></div>
    <div className="letter-grid"><Info label="Jenis Surat" value={item.service}/><Info label="Pemohon" value={item.applicant}/><Info label="Tanggal" value={item.date}/><label><span>Status</span><select value={st} onChange={e=>setSt(e.target.value)}>{['Menunggu','Diproses','Disetujui','Ditolak'].map(s=><option key={s}>{s}</option>)}</select></label></div>
    
    <div className="admin-note-field-wrap">
      <label className="form-field">
        <span>Catatan untuk warga</span>
        <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Contoh: Surat selesai dibuat, silakan datang ke kantor desa..."/>
      </label>
      <label className="form-field">
        <span>Tautan / Lampiran Dokumen (Opsional)</span>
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

function AdminAccount({logout}){return <section className="admin-mobile-card admin-account"><div className="admin-account-avatar">AD</div><h2>Admin Desa</h2><p>admin@mlorah.desa</p><button onClick={logout}>Logout</button></section>}

function AdminProductManager(){
  const{allProducts,updateProductStatus}=useAppState();
  const[tab,setTab]=useState('Semua');
  const[selected,setSelected]=useState(null);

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

    {list.length?<div className="admin-product-list">
      {list.map(p=>{
        const st=p.status||'Disetujui';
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
              <button className="btn-approve" onClick={()=>updateProductStatus(p.id,'Disetujui')}>✓ Setujui</button>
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
                <button className="btn-reject-confirm" onClick={()=>{updateProductStatus(p.id,'Ditolak',selected.adminNote||'Produk tidak memenuhi syarat.');setSelected(null);}}>Konfirmasi Tolak</button>
                <button className="btn-close-note" onClick={()=>setSelected(null)}>Tutup</button>
              </div>
            </div>
          )}
        </article>;
      })}
    </div>:<div className="admin-empty"><p>Tidak ada produk dalam kategori ini.</p></div>}
  </section>;
}
