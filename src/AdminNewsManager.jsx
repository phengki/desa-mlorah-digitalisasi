import React,{useState}from'react';
import{ChevronLeft,Eye,ImagePlus,PenLine,Plus,Trash2}from'lucide-react';
import{useAppState}from'./AppState';

const categories=['Pengumuman Desa','Kegiatan Desa','Informasi Pelayanan','UMKM Desa','Sosial Masyarakat'];
const blank={title:'',category:'Pengumuman Desa',author:'Admin Desa Mlorah',content:'',image:''};

export default function AdminNewsManager(){
  const{news,addNews,updateNews,removeNews}=useAppState();
  const[editing,setEditing]=useState(null);
  const[adding,setAdding]=useState(false);

  if(adding||editing){
    return <NewsForm article={editing||blank} cancel={()=>{setAdding(false);setEditing(null)}} save={article=>{if(editing)updateNews(article);else addNews(article);setAdding(false);setEditing(null)}}/>;
  }

  return <section className="admin-news">
    <div className="admin-news-header">
      <div>
        <h2>Kelola Berita</h2>
        <p>{news.length} artikel terpublikasi</p>
      </div>
      <button className="admin-add-btn" onClick={()=>setAdding(true)}><Plus size={16}/> Tambah Berita</button>
    </div>

    {news.length?<div className="admin-news-list">
      {news.map(article=><article className="admin-news-card" key={article.id}>
        <img src={article.image||'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85'} alt={article.title} className="admin-news-img"/>
        <div className="admin-news-body">
          <div className="admin-news-badge">
            <span>{article.category||'Pengumuman Desa'}</span>
            <small><Eye size={12}/> {article.views||0}</small>
          </div>
          <h3>{article.title}</h3>
          <p className="admin-news-meta">{article.author||'Admin'} · {article.date}</p>
          <div className="admin-news-actions">
            <button className="btn-edit" onClick={()=>setEditing(article)}><PenLine size={14}/> Edit</button>
            <button className="btn-delete" onClick={()=>{if(window.confirm(`Hapus berita "${article.title}"?`))removeNews(article.id)}}><Trash2 size={14}/> Hapus</button>
          </div>
        </div>
      </article>)}
    </div>:<div className="admin-empty">
      <p>Belum ada artikel berita.</p>
    </div>}
  </section>;
}

function NewsForm({article,cancel,save}){
  const[form,setForm]=useState(article);
  const change=(key,value)=>setForm(current=>({...current,[key]:value}));

  function submit(e){
    e.preventDefault();
    const now=new Date();
    save({
      ...form,
      id:form.id||`berita-${Date.now()}`,
      date:form.date||now.toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}),
      views:form.views||0,
      image:form.image||'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85'
    });
  }

  return <section className="admin-news-form-wrap">
    <div className="admin-news-form-header">
      <button type="button" className="admin-back-link" onClick={cancel}><ChevronLeft size={18}/> Kembali</button>
      <h2>{article.id?'Edit Artikel':'Tambah Artikel Baru'}</h2>
    </div>

    <form className="admin-news-form" onSubmit={submit}>
      <label className="form-field">
        <span>Judul Artikel</span>
        <input required value={form.title} onChange={e=>change('title',e.target.value)} placeholder="Masukkan judul berita desa..."/>
      </label>

      <label className="form-field">
        <span>Kategori</span>
        <select value={form.category} onChange={e=>change('category',e.target.value)}>
          {categories.map(cat=><option key={cat} value={cat}>{cat}</option>)}
        </select>
      </label>

      <label className="form-field">
        <span>Penulis</span>
        <input required value={form.author} onChange={e=>change('author',e.target.value)} placeholder="Nama penulis / Admin"/>
      </label>

      <label className="upload-field">
        <span>Foto / Sampul Artikel</span>
        <div>
          <ImagePlus size={23}/>
          <p>Pilih foto dari perangkat atau masukkan URL gambar<br/><small>JPG, PNG · Maks. 5 MB</small></p>
        </div>
        <input type="file" accept="image/*" onChange={e=>{
          const file=e.target.files?.[0];
          if(file){
            const reader=new FileReader();
            reader.onload=()=>change('image',reader.result);
            reader.readAsDataURL(file);
          }
        }}/>
      </label>

      <label className="form-field">
        <span>Atau URL Gambar</span>
        <input type="url" value={form.image} onChange={e=>change('image',e.target.value)} placeholder="https://images.unsplash.com/..."/>
      </label>

      <label className="form-field">
        <span>Isi Artikel</span>
        <textarea required rows={6} value={form.content} onChange={e=>change('content',e.target.value)} placeholder="Tuliskan berita atau pengumuman desa secara lengkap..."/>
      </label>

      <div className="admin-form-actions">
        <button type="button" className="btn-cancel" onClick={cancel}>Batal</button>
        <button type="submit" className="btn-save">Simpan Berita</button>
      </div>
    </form>
  </section>;
}
