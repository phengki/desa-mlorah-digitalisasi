import React,{createContext,useContext,useEffect,useMemo,useState}from'react';
import { products as initialProducts,news as initialNews } from './data';

const AppState=createContext();

const initialProductIds=new Set(initialProducts.map(product=>product.id));

const initialProfile={name:'cronos moon',nik:'3515 0802 0100 0001',kk:'3515 0802 0100 0009',email:'mooncronos58@gmail.com',address:'Mlorah, Desa Mlorah',dusun:'Mlorah',whatsapp:'0812 3456 7890',photo:''};

const seedUsers = [
  { id: 'usr-admin-super', email: 'admin@mlorah.desa', name: 'Superadmin Desa Mlorah', photo: '', role: 'superadmin', isProfileComplete: true, dusun: 'Mlorah', rt: '001', rw: '001', address: 'Mlorah, Desa Mlorah', whatsapp: '0812 3456 7890', joinedAt: '01 Agustus 2026' },
  { id: 'usr-1', email: 'mooncronos58@gmail.com', name: 'cronos moon', photo: '', role: 'warga', isProfileComplete: true, dusun: 'Mlorah', rt: '002', rw: '001', address: 'Mlorah, Desa Mlorah', whatsapp: '0812 3456 7890', joinedAt: '02 Agustus 2026' },
  { id: 'usr-2', email: 'budi.santoso99@gmail.com', name: 'Budi Santoso', photo: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80', role: 'warga', isProfileComplete: true, dusun: 'Ngrandu', rt: '004', rw: '002', address: 'Ngrandu, Desa Mlorah', whatsapp: '0813 9876 5432', joinedAt: '05 Agustus 2026' },
  { id: 'usr-3', email: 'siti.rahma@gmail.com', name: 'Siti Rahmawati', photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80', role: 'warga', isProfileComplete: true, dusun: 'Sugihan', rt: '001', rw: '003', address: 'Sugihan, Desa Mlorah', whatsapp: '0815 1122 3344', joinedAt: '06 Agustus 2026' },
];

const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}};

const normalizeOwner=product=>({...product,sellerId:product.sellerId||'umkm-rasa-mlorah',seller:product.seller||'UMKM Rasa Mlorah'});

const syncMarketplace=items=>items.forEach(item=>{if(!initialProducts.some(product=>product.id===item.id))initialProducts.unshift(item)});

const syncNews=items=>items.forEach(item=>{if(!initialNews.some(article=>article.id===item.id))initialNews.unshift(item)});

const isApproved=p=>!p.status||p.status==='Disetujui';

export function AppStateProvider({children}){
  const[profile,setProfile]=useState(()=>read('desa-profile',initialProfile));
  const[users,setUsers]=useState(()=>read('desa-users',seedUsers));
  const[currentUser,setCurrentUser]=useState(()=>read('desa-current-user',seedUsers[1]));
  
  // Data read with legacy backfill for userId
  const[owned,setOwned]=useState(()=>read('desa-owned-products',[]).map(p=>({...normalizeOwner(p),userId:p.userId||'usr-1'})));
  const[favoritesMap,setFavoritesMap]=useState(()=>{
    const raw = read('desa-favorites',[]);
    if(Array.isArray(raw)) return { 'usr-1': raw };
    return raw || {};
  });
  const[applications,setApplications]=useState(()=>read('desa-applications',[]).map(a=>({...a,userId:a.userId||'usr-1'})));
  const[adminNews,setAdminNews]=useState(()=>read('desa-news',[]));
  const[notifications,setNotifications]=useState(()=>read('desa-notifications',[]).map(n=>({...n,userId:n.userId||(n.for==='warga'?'usr-1':undefined)})));

  const currentUserId = currentUser?.id || 'usr-1';

  // Sync initial datasets
  syncMarketplace(owned);
  syncNews(adminNews);

  useEffect(()=>localStorage.setItem('desa-profile',JSON.stringify(profile)),[profile]);
  useEffect(()=>localStorage.setItem('desa-users',JSON.stringify(users)),[users]);
  useEffect(()=>localStorage.setItem('desa-current-user',JSON.stringify(currentUser)),[currentUser]);
  useEffect(()=>localStorage.setItem('desa-owned-products',JSON.stringify(owned)),[owned]);
  useEffect(()=>localStorage.setItem('desa-favorites',JSON.stringify(favoritesMap)),[favoritesMap]);
  useEffect(()=>localStorage.setItem('desa-applications',JSON.stringify(applications)),[applications]);
  useEffect(()=>localStorage.setItem('desa-news',JSON.stringify(adminNews)),[adminNews]);
  useEffect(()=>localStorage.setItem('desa-notifications',JSON.stringify(notifications)),[notifications]);

  // Sync compatibility between profile and currentUser
  useEffect(()=>{
    if(currentUser){
      setProfile(prev=>({...prev,...currentUser}));
    }
  },[currentUser]);

  // Derived user-isolated data
  const myOwned = useMemo(()=>owned.filter(p=>p.userId===currentUserId),[owned,currentUserId]);
  const myApplications = useMemo(()=>applications.filter(a=>a.userId===currentUserId),[applications,currentUserId]);
  const myFavorites = useMemo(()=>favoritesMap[currentUserId]||[],[favoritesMap,currentUserId]);
  const myNotifications = useMemo(()=>notifications.filter(n=>n.for==='warga'&&(n.userId===currentUserId||(!n.userId&&currentUserId==='usr-1'))),[notifications,currentUserId]);

  // Derived global product lists for marketplace
  const allProducts=[...owned,...initialProducts.filter(product=>!owned.some(item=>item.id===product.id))];
  const products=allProducts.filter(isApproved);

  const news=[...adminNews,...initialNews.filter(article=>!adminNews.some(item=>item.id===article.id))];

  const mkNotif=(type,title,text,refId,forTarget='warga',targetUserId=null)=>({
    id:`notif-${Date.now()}-${Math.floor(Math.random()*1e4)}`,
    type,
    for:forTarget,
    userId:targetUserId || (forTarget==='warga'?currentUserId:undefined),
    title,
    text,
    refId,
    time:new Date().toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}),
    read:false
  });
  
  const addNotification=notif=>setNotifications(prev=>[notif,...prev]);
  const markAllRead=()=>setNotifications(prev=>prev.map(n=>((n.for==='admin'||n.userId===currentUserId)?{...n,read:true}:n)));
  const markRead=id=>setNotifications(prev=>prev.map(n=>n.id===id?{...n,read:true}:n));

  // User Auth & Management
  const loginSimulatedGoogle=(email,name,photo='')=>{
    const existing = users.find(u=>u.email.toLowerCase()===email.toLowerCase());
    if(existing){
      setCurrentUser(existing);
      return existing;
    }
    const newUser = {
      id: `usr-${Date.now()}`,
      email,
      name,
      photo: photo || '',
      role: 'warga',
      isProfileComplete: false,
      dusun: 'Mlorah',
      rt: '001',
      rw: '001',
      joinedAt: new Date().toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'})
    };
    setUsers(prev=>[...prev,newUser]);
    setCurrentUser(newUser);
    return newUser;
  };

  const completeWargaProfile=(profileData)=>{
    if(!currentUser)return;
    const updated={...currentUser,...profileData,isProfileComplete:true};
    setCurrentUser(updated);
    setUsers(prev=>prev.map(u=>u.id===updated.id?updated:u));
    setProfile(prev=>({...prev,name:updated.name,email:updated.email,dusun:updated.dusun,photo:updated.photo||prev.photo}));
    
    // Trigger admin notification for new user registration
    addNotification(mkNotif('user','Pengguna Baru Bergabung',`Pengguna baru bergabung:\nNama: ${updated.name}\nDusun: ${updated.dusun}\nRT/RW: RT ${updated.rt}/RW ${updated.rw}`,updated.id,'admin'));
  };

  const logoutUser=()=>{
    setCurrentUser(null);
  };

  const updateUserRole=(userId,newRole)=>{
    setUsers(prev=>prev.map(u=>u.id===userId?{...u,role:newRole}:u));
    if(currentUser?.id===userId){
      setCurrentUser(prev=>({...prev,role:newRole}));
      if(newRole==='admin'||newRole==='superadmin'){
        localStorage.setItem('desa-admin-session','true');
        localStorage.setItem('desa-admin-role',newRole);
      }else{
        localStorage.removeItem('desa-admin-session');
        localStorage.removeItem('desa-admin-role');
      }
    }
  };

  const addAdminUser=(adminData)=>{
    const newAdmin={
      id: `usr-admin-${Date.now()}`,
      email: adminData.email,
      name: adminData.name,
      photo: '',
      role: adminData.role || 'admin',
      isProfileComplete: true,
      dusun: 'Mlorah',
      rt: '001',
      rw: '001',
      joinedAt: new Date().toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'})
    };
    setUsers(prev=>[...prev,newAdmin]);
    return newAdmin;
  };

  const addProduct=product=>{
    const newProd={userId:currentUserId,status:'Menunggu',adminNote:'',date:new Date().toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}),...normalizeOwner(product)};
    setOwned(items=>{const next=[newProd,...items];syncMarketplace(next);return next});
    addNotification(mkNotif('umkm','Pengajuan Produk UMKM',`Produk "${newProd.name}" oleh ${newProd.seller} menunggu verifikasi.`,newProd.id,'admin'));
  };

  const removeProduct=id=>{
    if(!initialProductIds.has(id)){
      const index=initialProducts.findIndex(product=>product.id===id);
      if(index>=0)initialProducts.splice(index,1);
    }
    setOwned(items=>items.filter(product=>product.id!==id));
    setFavoritesMap(prev=>({
      ...prev,
      [currentUserId]: (prev[currentUserId]||[]).filter(favId=>favId!==id)
    }));
  };

  const updateProduct=next=>{
    const normalized=normalizeOwner(next);
    const updated={...normalized,userId:normalized.userId||currentUserId,status:normalized.status==='Ditolak'?'Menunggu':(normalized.status||'Menunggu')};
    setOwned(items=>items.map(product=>product.id===updated.id?updated:product));
    const index=initialProducts.findIndex(product=>product.id===updated.id);
    if(index>=0)initialProducts[index]=updated;
  };

  const updateProductStatus=(id,status,adminNote)=>{
    const prod=owned.find(p=>p.id===id);
    setOwned(items=>items.map(p=>p.id===id?{...p,status,adminNote:adminNote!==undefined?adminNote:p.adminNote}:p));
    const idx=initialProducts.findIndex(p=>p.id===id);
    if(idx>=0)initialProducts[idx]={...initialProducts[idx],status,adminNote};
    const pname=prod?.name||'Produk Anda';
    const targetUserId=prod?.userId||'usr-1';
    
    if(status==='Disetujui')addNotification(mkNotif('umkm','Produk UMKM',`${pname} telah disetujui dan kini tampil di e-Pasar.`,id,'warga',targetUserId));
    else if(status==='Ditolak')addNotification(mkNotif('umkm','Produk UMKM',`${pname} ditolak.${adminNote?` Catatan: ${adminNote.slice(0,70)}${adminNote.length>70?'...':''}`:' Silakan perbaiki sesuai catatan admin.'}`,id,'warga',targetUserId));
  };

  const addApplication=data=>{
    const now=new Date();
    const application={userId:currentUserId,status:'Menunggu',adminNote:'',attachment:'',...data,id:`SRT-${now.getFullYear()}-${String(now.getTime()).slice(-6)}`,date:now.toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'})};
    setApplications(items=>[application,...items]);
    addNotification(mkNotif('surat','Pengajuan Surat Baru',`Pengajuan ${application.service} baru dari ${application.applicant}.`,application.id,'admin'));
    return application;
  };

  const updateApplicationStatus=(id,status)=>{
    const app=applications.find(i=>i.id===id);
    setApplications(items=>items.map(item=>item.id===id?{...item,status}:item));
    const msgs={'Disetujui':`Pengajuan ${app?.service||'surat'} Anda telah disetujui oleh perangkat desa.`,'Ditolak':`Pengajuan ${app?.service||'surat'} Anda ditolak. Silakan lihat catatan dari perangkat desa.`,'Selesai':`Pengajuan ${app?.service||'surat'} Anda telah selesai diproses.`,'Diproses':`Pengajuan ${app?.service||'surat'} Anda sedang diproses oleh perangkat desa.`};
    const targetUserId=app?.userId||'usr-1';
    if(msgs[status])addNotification(mkNotif('surat','Pelayanan Surat',msgs[status],id,'warga',targetUserId));
  };

  const updateApplicationNote=(id,adminNote,attachment)=>{
    const app=applications.find(i=>i.id===id);
    setApplications(items=>items.map(item=>item.id===id?{...item,adminNote,attachment:attachment!==undefined?attachment:item.attachment}:item));
    const targetUserId=app?.userId||'usr-1';
    if(adminNote&&adminNote.trim())addNotification(mkNotif('surat','Catatan Perangkat Desa',`Perangkat desa memberikan catatan baru: "${adminNote.slice(0,80)}${adminNote.length>80?'...':''}"`,id,'warga',targetUserId));
  };

  // News CRUD for admin
  const addNews=article=>{const now=new Date();const next={...article,id:article.id||`berita-${Date.now()}`,date:article.date||now.toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}),views:article.views||0};setAdminNews(items=>{const nextList=[next,...items];syncNews(nextList);return nextList});return next};

  const updateNews=updated=>{setAdminNews(items=>{const exists=items.some(a=>a.id===updated.id);if(exists){return items.map(a=>a.id===updated.id?{...a,...updated}:a)}return items});const idx=initialNews.findIndex(a=>a.id===updated.id);if(idx>=0){initialNews[idx]={...initialNews[idx],...updated}}};

  const removeNews=id=>{setAdminNews(items=>items.filter(a=>a.id!==id));const idx=initialNews.findIndex(a=>a.id===id);if(idx>=0)initialNews.splice(idx,1)};

  const toggleFavorite=id=>{
    setFavoritesMap(prev=>{
      const list=prev[currentUserId]||[];
      const nextList=list.includes(id)?list.filter(x=>x!==id):[...list,id];
      return {...prev,[currentUserId]:nextList};
    });
  };

  const updateUserProfile=(profileData)=>{
    if(!currentUser)return;
    const updated={...currentUser,...profileData};
    setCurrentUser(updated);
    setUsers(prev=>prev.map(u=>u.id===updated.id?updated:u));
    setProfile(prev=>({...prev,...updated}));
  };

  const value=useMemo(()=>({
    profile,
    setProfile,
    updateUserProfile,
    users,
    currentUser,
    loginSimulatedGoogle,
    completeWargaProfile,
    logoutUser,
    updateUserRole,
    addAdminUser,
    products,
    allProducts,
    owned,
    myOwned,
    news,
    adminNews,
    addProduct,
    removeProduct,
    updateProduct,
    updateProductStatus,
    applications,
    myApplications,
    addApplication,
    updateApplicationStatus,
    updateApplicationNote,
    favorites: myFavorites,
    toggleFavorite,
    addNews,
    updateNews,
    removeNews,
    notifications,
    myNotifications,
    addNotification,
    markAllRead,
    markRead
  }),[profile,users,currentUser,products,allProducts,owned,myOwned,news,adminNews,applications,myApplications,myFavorites,notifications,myNotifications]);

  return <AppState.Provider value={value}>{children}</AppState.Provider>;
}

export const useAppState=()=>useContext(AppState);

