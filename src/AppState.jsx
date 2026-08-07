import React,{createContext,useContext,useEffect,useMemo,useState}from'react';
import { products as initialProducts,news as initialNews } from './data';

const AppState=createContext();

const initialProductIds=new Set(initialProducts.map(product=>product.id));

const initialProfile={name:'cronos moon',nik:'3515 0802 0100 0001',kk:'3515 0802 0100 0009',email:'mooncronos58@gmail.com',address:'Dusun Mlorah, Desa Mlorah',dusun:'Dusun Mlorah',whatsapp:'0812 3456 7890',photo:''};

const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}};

const normalizeOwner=product=>({...product,sellerId:product.sellerId||'umkm-rasa-mlorah',seller:product.seller||'UMKM Rasa Mlorah'});

const syncMarketplace=items=>items.forEach(item=>{if(!initialProducts.some(product=>product.id===item.id))initialProducts.unshift(item)});

const syncNews=items=>items.forEach(item=>{if(!initialNews.some(article=>article.id===item.id))initialNews.unshift(item)});

const isApproved=p=>!p.status||p.status==='Disetujui';

export function AppStateProvider({children}){
  const[profile,setProfile]=useState(()=>read('desa-profile',initialProfile));
  const[owned,setOwned]=useState(()=>read('desa-owned-products',[]).map(normalizeOwner));
  const[favorites,setFavorites]=useState(()=>read('desa-favorites',[]));
  const[applications,setApplications]=useState(()=>read('desa-applications',[]));
  const[adminNews,setAdminNews]=useState(()=>read('desa-news',[]));
  const[notifications,setNotifications]=useState(()=>read('desa-notifications',[]));

  // keep initial datasets in sync with added items
  syncMarketplace(owned);
  syncNews(adminNews);

  useEffect(()=>localStorage.setItem('desa-profile',JSON.stringify(profile)),[profile]);
  useEffect(()=>localStorage.setItem('desa-owned-products',JSON.stringify(owned)),[owned]);
  useEffect(()=>localStorage.setItem('desa-favorites',JSON.stringify(favorites)),[favorites]);
  useEffect(()=>localStorage.setItem('desa-applications',JSON.stringify(applications)),[applications]);
  useEffect(()=>localStorage.setItem('desa-news',JSON.stringify(adminNews)),[adminNews]);
  useEffect(()=>localStorage.setItem('desa-notifications',JSON.stringify(notifications)),[notifications]);

  // Derived product lists
  const allProducts=[...owned,...initialProducts.filter(product=>!owned.some(item=>item.id===product.id))];
  const products=allProducts.filter(isApproved);

  const news=[...adminNews,...initialNews.filter(article=>!adminNews.some(item=>item.id===article.id))];

  const mkNotif=(type,title,text,refId)=>({id:`notif-${Date.now()}-${Math.floor(Math.random()*1e4)}`,type,title,text,refId,time:new Date().toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}),read:false});
  const addNotification=notif=>setNotifications(prev=>[notif,...prev]);
  const markAllRead=()=>setNotifications(prev=>prev.map(n=>({...n,read:true})));

  const addProduct=product=>setOwned(items=>{const next=[{status:'Menunggu',adminNote:'',...normalizeOwner(product)},...items];syncMarketplace(next);return next});
  const removeProduct=id=>{if(!initialProductIds.has(id)){const index=initialProducts.findIndex(product=>product.id===id);if(index>=0)initialProducts.splice(index,1)}setOwned(items=>items.filter(product=>product.id!==id));setFavorites(items=>items.filter(favoriteId=>favoriteId!==id))};
  const updateProduct=next=>{const normalized=normalizeOwner(next);const updated={...normalized,status:normalized.status==='Ditolak'?'Menunggu':(normalized.status||'Menunggu')};setOwned(items=>items.map(product=>product.id===updated.id?updated:product));const index=initialProducts.findIndex(product=>product.id===updated.id);if(index>=0)initialProducts[index]=updated};
  const updateProductStatus=(id,status,adminNote)=>{const prod=owned.find(p=>p.id===id);setOwned(items=>items.map(p=>p.id===id?{...p,status,adminNote:adminNote!==undefined?adminNote:p.adminNote}:p));const idx=initialProducts.findIndex(p=>p.id===id);if(idx>=0)initialProducts[idx]={...initialProducts[idx],status,adminNote};const pname=prod?.name||'Produk Anda';if(status==='Disetujui')addNotification(mkNotif('umkm','Produk UMKM',`${pname} telah disetujui dan kini tampil di e-Pasar.`,id));else if(status==='Ditolak')addNotification(mkNotif('umkm','Produk UMKM',`${pname} ditolak.${adminNote?` Catatan: ${adminNote.slice(0,70)}${adminNote.length>70?'...':''}`:' Silakan perbaiki sesuai catatan admin.'}`,id));};

  const addApplication=data=>{const now=new Date();const application={status:'Menunggu',adminNote:'',attachment:'',...data,id:`SRT-${now.getFullYear()}-${String(now.getTime()).slice(-6)}`,date:now.toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'})};setApplications(items=>[application,...items]);return application};

  const updateApplicationStatus=(id,status)=>{const app=applications.find(i=>i.id===id);setApplications(items=>items.map(item=>item.id===id?{...item,status}:item));const msgs={'Disetujui':`Pengajuan ${app?.service||'surat'} Anda telah disetujui oleh perangkat desa.`,'Ditolak':`Pengajuan ${app?.service||'surat'} Anda ditolak. Silakan lihat catatan dari perangkat desa.`,'Selesai':`Pengajuan ${app?.service||'surat'} Anda telah selesai diproses.`,'Diproses':`Pengajuan ${app?.service||'surat'} Anda sedang diproses oleh perangkat desa.`};if(msgs[status])addNotification(mkNotif('surat','Pelayanan Surat',msgs[status],id));};
  const updateApplicationNote=(id,adminNote,attachment)=>{setApplications(items=>items.map(item=>item.id===id?{...item,adminNote,attachment:attachment!==undefined?attachment:item.attachment}:item));if(adminNote&&adminNote.trim())addNotification(mkNotif('surat','Catatan Perangkat Desa',`Perangkat desa memberikan catatan baru: "${adminNote.slice(0,80)}${adminNote.length>80?'...':''}"`,id));};

  // News CRUD for admin
  const addNews=article=>{const now=new Date();const next={...article,id:article.id||`berita-${Date.now()}`,date:article.date||now.toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}),views:article.views||0};setAdminNews(items=>{const nextList=[next,...items];syncNews(nextList);return nextList});return next};

  const updateNews=updated=>{setAdminNews(items=>{const exists=items.some(a=>a.id===updated.id);if(exists){return items.map(a=>a.id===updated.id?{...a,...updated}:a)}return items});const idx=initialNews.findIndex(a=>a.id===updated.id);if(idx>=0){initialNews[idx]={...initialNews[idx],...updated}}};

  const removeNews=id=>{setAdminNews(items=>items.filter(a=>a.id!==id));const idx=initialNews.findIndex(a=>a.id===id);if(idx>=0)initialNews.splice(idx,1)};

  const toggleFavorite=id=>setFavorites(items=>items.includes(id)?items.filter(x=>x!==id):[...items,id]);

  const value=useMemo(()=>({profile,setProfile,products,allProducts,owned,news,adminNews,addProduct,removeProduct,updateProduct,updateProductStatus,applications,addApplication,updateApplicationStatus,updateApplicationNote,favorites,toggleFavorite,addNews,updateNews,removeNews,notifications,addNotification,markAllRead}),[profile,products,allProducts,owned,news,adminNews,applications,favorites,notifications]);

  return <AppState.Provider value={value}>{children}</AppState.Provider>;
}

export const useAppState=()=>useContext(AppState);
