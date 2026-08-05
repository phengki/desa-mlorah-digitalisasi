import React from 'react';
import { FileCheck2, HeartHandshake, House, Store, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { services } from './services';

const icons={home:House,store:Store,heart:HeartHandshake,file:FileCheck2};
export default function ServicePage(){const go=useNavigate();return <main className="screen service-screen"><header className="topbar"><button className="icon-btn" onClick={()=>go(-1)}>‹</button><div className="top-title">Pelayanan Desa</div><span className="detail-header-space"/></header><section className="service-intro"><span>LAYANAN ONLINE</span><h1>Urus surat lebih<br/><b>mudah dari rumah</b></h1><p>Pilih layanan yang sesuai dengan kebutuhan Anda.</p></section><h2 className="group-title">Pilih jenis layanan</h2><div className="service-options">{services.map(service=>{const Icon=icons[service.type];return <Link to={`/layanan/form/${service.id}`} className="service-option" key={service.id}><span className="option-icon"><Icon size={25}/></span><div><h3>{service.title}</h3><p>{service.description}</p><button>Ajukan <ChevronRight size={15}/></button></div></Link>})}</div></main>}
