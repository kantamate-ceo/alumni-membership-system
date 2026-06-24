import React, { useState, useEffect, useCallback } from 'react';
import { getUser, clearAuth, isAdmin } from '../services/auth';

const TABS = [
  { key: 'dashboard', label: 'Dashboard',  icon: '🏠', adminOnly: false },
  { key: 'shop',      label: 'Shop',        icon: '🛒', adminOnly: false },
  { key: 'orders',    label: 'Orders',      icon: '📦', adminOnly: false },
  { key: 'subscription', label: 'Membership', icon: '⭐', adminOnly: false },
  { key: 'profile',   label: 'Profile',     icon: '👤', adminOnly: false },
  { key: 'analytics', label: 'Analytics',   icon: '📊', adminOnly: true  },
  { key: 'admin',     label: 'Admin',       icon: '⚙️', adminOnly: true  },
];

/* Bottom nav shows max 5 items; admins get 'More' replaced by compact set */
const BOTTOM_TABS = ['dashboard', 'shop', 'orders', 'subscription', 'profile'];
const BOTTOM_TABS_ADMIN = ['dashboard', 'shop', 'orders', 'analytics', 'admin'];

export default function Layout({ activeTab, onTabChange, children }) {
  const user = getUser();
  const admin = isAdmin();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const visibleTabs = TABS.filter(t => !t.adminOnly || admin);
  const bottomTabKeys = admin ? BOTTOM_TABS_ADMIN : BOTTOM_TABS;
  const bottomTabs = bottomTabKeys.map(k => TABS.find(t => t.key === k)).filter(Boolean);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const handleTabChange = (key) => {
    onTabChange(key);
    closeDrawer();
  };

  const handleLogout = () => {
    clearAuth();
    window.location.reload();
  };

  /* Close drawer on Escape */
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closeDrawer(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [closeDrawer]);

  /* Lock body scroll when drawer open */
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  return (
    <div className="app-container">
      {/* ── Top Header ─────────────────────────────────────── */}
      <header className="header">
        <div className="header-logo">
          <span className="header-logo-icon">🏛️</span>
          <div>
            <div className="header-logo-text">สมาคมศิษย์เก่า</div>
            <div className="header-logo-sub">คณะสถาปัตยกรรมศาสตร์ RSU</div>
          </div>
        </div>

        {/* Desktop nav */}
        <nav className="header-nav">
          {visibleTabs.map(tab => (
            <button
              key={tab.key}
              className={`nav-btn ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => handleTabChange(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Desktop user info */}
        <div className="header-user">
          <span className="header-user-name">{user?.fullName || user?.email}</span>
          {admin && <span className="badge badge-active">Admin</span>}
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </div>

        {/* Mobile hamburger */}
        <button
          className={`hamburger-btn ${drawerOpen ? 'open' : ''}`}
          onClick={() => setDrawerOpen(o => !o)}
          aria-label="เมนู"
        >
          <span className="hamburger-bar" />
          <span className="hamburger-bar" />
          <span className="hamburger-bar" />
        </button>
      </header>

      {/* ── Drawer overlay ─────────────────────────────────── */}
      <div
        className={`drawer-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* ── Side Drawer ────────────────────────────────────── */}
      <aside className={`drawer ${drawerOpen ? 'open' : ''}`} aria-label="Navigation menu">
        <div className="drawer-header">
          <div className="drawer-user-icon">👤</div>
          <div className="drawer-user-name">{user?.fullName || 'Member'}</div>
          <div className="drawer-user-email">{user?.email}</div>
          {admin && <div className="drawer-badge">⚙️ Admin</div>}
        </div>

        <nav className="drawer-nav">
          {visibleTabs.map((tab, i) => {
            const showDivider = i > 0 && tab.adminOnly && !visibleTabs[i - 1].adminOnly;
            return (
              <React.Fragment key={tab.key}>
                {showDivider && <div className="drawer-divider" />}
                <button
                  className={`drawer-nav-item ${activeTab === tab.key ? 'active' : ''}`}
                  onClick={() => handleTabChange(tab.key)}
                >
                  <span className="drawer-nav-icon">{tab.icon}</span>
                  {tab.label}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="drawer-footer">
          <button className="drawer-logout-btn" onClick={handleLogout}>
            <span style={{ fontSize: 18 }}>🚪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main content ───────────────────────────────────── */}
      <main className="main-content">{children}</main>

      {/* ── Footer (desktop) ───────────────────────────────── */}
      <footer className="app-footer" style={{ textAlign: 'center', padding: '14px', fontSize: '12px', color: '#6b7280', borderTop: '1px solid #e5e7eb' }}>
        © 2026 สมาคมศิษย์เก่าคณะสถาปัตยกรรมศาสตร์ มหาวิทยาลัยรังสิต
      </footer>

      {/* ── Bottom Navigation (mobile) ─────────────────────── */}
      <nav className="bottom-nav" aria-label="Bottom navigation">
        <div className="bottom-nav-inner">
          {bottomTabs.map(tab => (
            <button
              key={tab.key}
              className={`bottom-nav-item ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => handleTabChange(tab.key)}
            >
              <span className="bottom-nav-icon">{tab.icon}</span>
              <span className="bottom-nav-label">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
