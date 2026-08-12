import React, { useState } from 'react';
import { Users, UserPlus, ShieldCheck, UserCheck, MapPin, TrendingUp, Search } from 'lucide-react';
import { useAppState } from './AppState';

export default function AdminUserManager() {
  const { users, currentUser, updateUserRole, addAdminUser } = useAppState();
  const [filterRole, setFilterRole] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', role: 'admin' });
  const [msg, setMsg] = useState('');

  // Role diambil murni dari Supabase session \u2014 TIDAK menggunakan localStorage
  const effectiveRole = currentUser?.role;
  const isSuperAdmin = effectiveRole === 'superadmin';

  // User Stats Calculation
  const totalUsers = users.length;
  const wargaCount = users.filter(u => u.role === 'warga').length;
  const adminCount = users.filter(u => u.role === 'admin' || u.role === 'superadmin').length;
  
  // Rekap per Dusun (5 dusun resmi Desa Mlorah)
  const DUSUN_LIST = ['Mlorah', 'Ngrandu', 'Sugihan', 'Tugu', 'Sugihwaras'];
  const dusunStats = Object.fromEntries(
    DUSUN_LIST.map(d => [d, users.filter(u => u.dusun === d).length])
  );

  // Monthly user growth simulation/rekap
  const monthlyGrowth = [
    { month: 'Mei', count: 12 },
    { month: 'Jun', count: 28 },
    { month: 'Jul', count: 45 },
    { month: 'Agt', count: users.length },
  ];

  // Filtering users
  const filteredUsers = users.filter(u => {
    const matchRole = filterRole === 'Semua' || u.role.toLowerCase() === filterRole.toLowerCase();
    const matchQuery = u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      (u.dusun && u.dusun.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchRole && matchQuery;
  });

  const handleRoleChange = async (userId, newRole) => {
    if (!isSuperAdmin) {
      alert('Hanya Superadmin yang memiliki wewenang mengubah role pengguna.');
      return;
    }
    try {
      await updateUserRole(userId, newRole);
      setMsg('Role pengguna berhasil diperbarui!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message || 'Gagal mengubah role pengguna.');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!newAdmin.name || !newAdmin.email) return;
    try {
      await addAdminUser(newAdmin);
      setNewAdmin({ name: '', email: '', role: 'admin' });
      setShowAddModal(false);
      setMsg(`Berhasil menambahkan ${newAdmin.name} sebagai ${newAdmin.role}!`);
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message || 'Gagal menambahkan admin.');
    }
  };

  return (
    <div className="admin-user-manager">
      <div className="admin-mobile-section-head">
        <div>
          <h2>Manajemen Pengguna</h2>
          <p>Total {totalUsers} pengguna terdaftar</p>
        </div>
        {isSuperAdmin && (
          <button className="btn-add-admin" onClick={() => setShowAddModal(true)}>
            <UserPlus size={16} /> + Tambah Admin
          </button>
        )}
      </div>

      {msg && <div className="admin-toast-msg">{msg}</div>}

      {/* Ringkasan Statistik Cards */}
      <div className="admin-user-stats-grid">
        <div className="user-stat-card">
          <div className="stat-ic-bg green"><Users size={18} /></div>
          <div>
            <small>Total Pengguna</small>
            <strong>{totalUsers}</strong>
          </div>
        </div>
        <div className="user-stat-card">
          <div className="stat-ic-bg blue"><UserCheck size={18} /></div>
          <div>
            <small>Total Warga</small>
            <strong>{wargaCount}</strong>
          </div>
        </div>
        <div className="user-stat-card">
          <div className="stat-ic-bg purple"><ShieldCheck size={18} /></div>
          <div>
            <small>Admin / Superadmin</small>
            <strong>{adminCount}</strong>
          </div>
        </div>
      </div>

      {/* Rekap Per Dusun */}
      <div className="admin-mobile-card dusun-rekap-card">
        <h3><MapPin size={16} color="#00a959" /> Rekap Warga per Dusun</h3>
        <div className="dusun-bars">
          {Object.entries(dusunStats).map(([dusunName, count]) => {
            const pct = totalUsers ? Math.round((count / totalUsers) * 100) : 0;
            return (
              <div key={dusunName} className="dusun-bar-item">
                <div className="dusun-label">
                  <span>{dusunName}</span>
                  <strong>{count} warga ({pct}%)</strong>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.max(pct, 5)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rekap Pertumbuhan Pengguna */}
      <div className="admin-mobile-card growth-rekap-card">
        <h3><TrendingUp size={16} color="#00a959" /> Pertumbuhan Pengguna Bulan Ini</h3>
        <div className="growth-chart">
          {monthlyGrowth.map((g) => (
            <div key={g.month} className="growth-col">
              <div className="growth-bar" style={{ height: `${Math.min(g.count * 2.5, 80)}px` }}>
                <span>{g.count}</span>
              </div>
              <small>{g.month}</small>
            </div>
          ))}
        </div>
      </div>

      {/* Filter & Search */}
      <div className="user-list-controls">
        <div className="search-row-user">
          <Search size={17} />
          <input
            type="text"
            placeholder="Cari nama, email, dusun..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="chips user-chips">
          {['Semua', 'Warga', 'Admin', 'Superadmin'].map((role) => (
            <button
              key={role}
              onClick={() => setFilterRole(role)}
              className={filterRole === role ? 'selected' : ''}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Pengguna */}
      <div className="user-list-wrapper">
        {filteredUsers.length ? (
          filteredUsers.map((u) => (
            <div key={u.id} className="user-item-card">
              <div className="user-avatar-circle">
                {u.photo ? <img src={u.photo} alt={u.name} /> : u.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="user-info-detail">
                <div className="user-name-role">
                  <strong>{u.name}</strong>
                  <span className={`role-badge role-${u.role}`}>{u.role}</span>
                </div>
                <small className="user-email-text">{u.email}</small>
                <p className="user-address-text">
                  📍 {u.dusun || 'Desa Mlorah'} {u.rt ? `· RT ${u.rt}/RW ${u.rw}` : ''}
                </p>
                <small className="user-date-text">Bergabung: {u.joinedAt || 'Agustus 2026'}</small>
              </div>

              {/* Action untuk Superadmin */}
              {isSuperAdmin && u.role !== 'superadmin' && (
                <div className="user-role-actions">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    className="select-role-change"
                  >
                    <option value="warga">Set Warga</option>
                    <option value="admin">Set Admin</option>
                  </select>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="admin-empty">
            <Users size={28} />
            <p>Tidak ada pengguna ditemukan.</p>
          </div>
        )}
      </div>

      {/* Modal Tambah Admin Baru */}
      {showAddModal && (
        <div className="modal-overlay-user">
          <div className="modal-content-user">
            <div className="modal-head-user">
              <h3>Tambah Pengelola / Admin Baru</h3>
              <button onClick={() => setShowAddModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateAdmin} className="modal-form-user">
              <label>
                <span>Nama Lengkap</span>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pak Suprianto"
                  value={newAdmin.name}
                  onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                />
              </label>
              <label>
                <span>Email Perangkat Desa</span>
                <input
                  type="email"
                  required
                  placeholder="perangkat@mlorah.desa"
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                />
              </label>
              <label>
                <span>Tingkat Akses (Role)</span>
                <select
                  value={newAdmin.role}
                  onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
                >
                  <option value="admin">Admin Layanan Desa</option>
                  <option value="superadmin">Superadmin (Akses Penuh)</option>
                </select>
              </label>

              <div className="modal-btn-row">
                <button type="button" className="btn-cancel" onClick={() => setShowAddModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn-submit-admin">
                  Simpan Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
