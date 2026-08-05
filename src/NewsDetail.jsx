import React from 'react';
import { CalendarDays, ChevronLeft, Eye, UserRound } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { news } from './data';

export default function NewsDetail() {
  const { newsId } = useParams(); const navigate = useNavigate(); const item = news.find((article) => article.id === newsId) || news[0];
  return <main className="screen detail-screen news-detail"><header className="topbar"><button className="icon-btn" onClick={() => navigate(-1)} aria-label="Kembali"><ChevronLeft size={22}/></button><div className="top-title">Detail Berita</div><span className="detail-header-space"/></header><img className="detail-image" src={item.image} alt=""/><article className="article-content"><span className="source">BERITA DESA</span><h1>{item.title}</h1><div className="article-meta"><span><CalendarDays size={14}/>{item.date}</span><span><Eye size={14}/>{item.views} dilihat</span></div><div className="author-line"><span><UserRound size={17}/></span><div><small>PENULIS</small><strong>{item.author}</strong></div></div>{item.content.split('\n\n').map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</article></main>;
}
