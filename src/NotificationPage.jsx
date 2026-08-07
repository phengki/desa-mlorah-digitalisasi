import React from 'react';
import { Bell, BellOff, ChevronLeft, FileText, Store } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from './AppState';

const iconByType = { surat: FileText, umkm: Store };

const destByType = { surat: '/layanan/track', umkm: '/toko-saya' };

export default function NotificationPage() {
  const go = useNavigate();
  const { notifications, markAllRead, markRead } = useAppState();
  const wargaNotifications = notifications.filter(n => n.for !== 'admin');
  const unread = wargaNotifications.filter(n => !n.read).length;

  function handleClick(item) {
    markRead(item.id);
    const dest = destByType[item.type];
    if (dest) go(dest);
  }

  return (
    <main className="screen notification-screen">
      <header className="topbar">
        <button className="icon-btn" onClick={() => go(-1)}><ChevronLeft size={22} /></button>
        <div className="top-title">Notifikasi</div>
        {unread > 0
          ? <button className="notif-read-all-btn" onClick={markAllRead}>Tandai Dibaca</button>
          : <span className="detail-header-space" />}
      </header>

      <p className="page-subtitle">Informasi terbaru untuk Anda</p>

      {wargaNotifications.length === 0
        ? <div className="notif-empty">
            <BellOff size={38} />
            <p>Belum ada notifikasi</p>
            <small>Notifikasi akan muncul saat status surat atau produk UMKM Anda berubah.</small>
          </div>
        : <div className="notification-list">
            {wargaNotifications.map((item, index) => {
              const Icon = iconByType[item.type] || Bell;
              return (
                <article
                  key={item.id || index}
                  className={'notification-item ' + (!item.read ? 'unread' : '') + (destByType[item.type] ? ' clickable' : '')}
                  onClick={() => handleClick(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && handleClick(item)}
                >
                  <span><Icon size={21} /></span>
                  <div>
                    <small>{item.title}</small>
                    <h2>{item.text}</h2>
                    <p>{item.time}</p>
                  </div>
                  {!item.read && <i />}
                </article>
              );
            })}
          </div>
      }
    </main>
  );
}
