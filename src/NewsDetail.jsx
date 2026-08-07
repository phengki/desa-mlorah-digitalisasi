import React,{useEffect} from'react';import{CalendarDays,ChevronLeft,Eye,UserRound}from'lucide-react';import{Link,useNavigate,useParams}from'react-router-dom';import{useAppState}from'./AppState';

const categories=['Pengumuman Desa','Kegiatan Desa','Informasi Pelayanan','UMKM Desa','Sosial Masyarakat'];
const categoryFor=(item,all)=>item.category||categories[all.indexOf(item)%categories.length];

export default function NewsDetail(){
	const{newsId}=useParams();
	const navigate=useNavigate();
	const {news,updateNews}=useAppState();
	const item=news.find(article=>article.id===newsId)||news[0]||{};
	const related=news.filter(article=>article.id!==item.id).slice(0,2);

	useEffect(()=>{if(item && item.id){updateNews({...item,views:(item.views||0)+1})}},[item?.id]);

	return <main className="screen detail-screen news-detail"><header className="topbar"><button className="icon-btn" onClick={()=>navigate(-1)}><ChevronLeft size={22}/></button><div className="top-title">Detail Berita</div><span className="detail-header-space"/></header><img className="detail-image" src={item.image} alt=""/><article className="article-content"><span className="news-category">{categoryFor(item,news)}</span><h1>{item.title}</h1><div className="article-meta"><span><CalendarDays size={14}/>{item.date}</span><span><Eye size={14}/>{item.views} dilihat</span></div><div className="author-line"><span><UserRound size={17}/></span><div><small>PENULIS</small><strong>{item.author}</strong></div></div>{(item.content||'').split('\n\n').map(paragraph=><p key={paragraph}>{paragraph}</p>)}</article><section className="related-news"><h2>Berita Terkait</h2>{related.map(article=><Link to={`/berita/${article.id}`} key={article.id}><img src={article.image} alt=""/><div><span>{categoryFor(article,news)}</span><h3>{article.title}</h3><small>{article.date}</small></div></Link>)}</section></main>
}
