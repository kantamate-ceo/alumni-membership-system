import React, { useEffect, useState } from 'react';
import { memberApi, productApi, subscriptionApi } from '../services/api';

function StatusBadge({ status }) {
  const cls = (status || 'pending').replace(/_/g, '-');
  return <span className={`badge badge-${cls}`}>{status}</span>;
}

function StockBadge({ product }) {
  if (product.outOfStock) return <span className="badge badge-cancelled">Out of Stock</span>;
  if (product.lowStock) return <span className="badge badge-pending">Low Stock</span>;
  return <span className="badge badge-active">OK</span>;
}

export default function AdminDashboard() {
  const [members, setMembers] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeSubs, setActiveSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('members');
  const [memberFilter, setMemberFilter] = useState('');
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] = useState({ name: '', sku: '', price: '', stock: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    Promise.all([
      memberApi.getAll({ limit: 100 }),
      productApi.getAll(),
      subscriptionApi.getActive(),
    ]).then(([m, p, s]) => {
      setMembers(m.members || []);
      setProducts(p.products || []);
      setActiveSubs(s.subscriptions || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await productApi.create({ ...productForm, price: Number(productForm.price), stock: Number(productForm.stock) });
      setMsg('Product created!');
      setShowProductForm(false);
      setProductForm({ name: '', sku: '', price: '', stock: '', description: '' });
      const r = await productApi.getAll();
      setProducts(r.products || []);
    } catch (err) {
      setMsg('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredMembers = members.filter(m =>
    !memberFilter ||
    m.email?.toLowerCase().includes(memberFilter.toLowerCase()) ||
    m.full_name?.includes(memberFilter)
  );

  if (loading) return <div className="loading-page"><div className="loading-spinner" /><span>Loading admin...</span></div>;

  const SECTIONS = [
    { key: 'members',       label: `Members (${members.length})`,           icon: '👥' },
    { key: 'products',      label: `Products (${products.length})`,         icon: '📦' },
    { key: 'subscriptions', label: `Subscriptions (${activeSubs.length})`,  icon: '⭐' },
  ];

  return (
    <div>
      <h1 className="page-title">⚙️ Admin Dashboard</h1>

      {msg && (
        <div className={`alert ${msg.startsWith('Error') ? 'alert-error' : 'alert-success'}`}>
          {msg}
          <button onClick={() => setMsg('')} style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>✕</button>
        </div>
      )}

      {/* Section tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, overflowX: 'auto', paddingBottom: 2 }}>
        {SECTIONS.map(s => (
          <button
            key={s.key}
            className={`btn btn-sm ${activeSection === s.key ? 'btn-primary' : 'btn-secondary'}`}
            style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            onClick={() => setActiveSection(s.key)}
          >
            {s.icon} {s.label}
          </button>
        ))}
      </div>

      {/* ── Members ─────────────────────────────────────── */}
      {activeSection === 'members' && (
        <div>
          <div style={{ marginBottom: 14 }}>
            <input
              className="form-input"
              placeholder="🔍 ค้นหาด้วยอีเมลหรือชื่อ..."
              value={memberFilter}
              onChange={e => setMemberFilter(e.target.value)}
            />
          </div>

          {/* Desktop table */}
          <div className="card mobile-hide-on-mobile">
            <div className="card-title">All Members ({filteredMembers.length})</div>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Phone</th><th>Year</th><th>Status</th><th>Joined</th></tr>
                </thead>
                <tbody>
                  {filteredMembers.map(m => (
                    <tr key={m.id}>
                      <td style={{ fontWeight: 600 }}>{m.full_name}</td>
                      <td style={{ fontSize: 13 }}>{m.email}</td>
                      <td style={{ fontSize: 13 }}>{m.phone}</td>
                      <td>{m.graduation_year}</td>
                      <td><StatusBadge status={m.status} /></td>
                      <td style={{ fontSize: 12, color: '#6b7280' }}>{new Date(m.created_at).toLocaleDateString('th-TH')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile member cards */}
          <div className="mobile-card-list">
            {filteredMembers.map(m => (
              <div key={m.id} className="mobile-card-item">
                <div className="mobile-card-row">
                  <span style={{ fontWeight: 700, fontSize: 15 }}>{m.full_name}</span>
                  <StatusBadge status={m.status} />
                </div>
                <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 6 }}>{m.email}</div>
                <div className="mobile-card-row">
                  <span className="mobile-card-label">📱 {m.phone}</span>
                  <span className="mobile-card-label">🎓 {m.graduation_year}</span>
                </div>
              </div>
            ))}
            {filteredMembers.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">👥</div>
                <div className="empty-state-text">ไม่พบสมาชิก</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Products ─────────────────────────────────────── */}
      {activeSection === 'products' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <button
              className={`btn ${showProductForm ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => setShowProductForm(s => !s)}
            >
              {showProductForm ? '✕ Cancel' : '+ Add Product'}
            </button>
          </div>

          {showProductForm && (
            <div className="card mb-6">
              <div className="card-title">New Product</div>
              <form onSubmit={handleCreateProduct}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input className="form-input" required value={productForm.name}
                      onChange={e => setProductForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SKU *</label>
                    <input className="form-input" required value={productForm.sku}
                      onChange={e => setProductForm(f => ({ ...f, sku: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Price (฿) *</label>
                    <input className="form-input" type="number" inputMode="decimal" required value={productForm.price}
                      onChange={e => setProductForm(f => ({ ...f, price: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Initial Stock *</label>
                    <input className="form-input" type="number" inputMode="numeric" required value={productForm.stock}
                      onChange={e => setProductForm(f => ({ ...f, stock: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input className="form-input" value={productForm.description}
                    onChange={e => setProductForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <button className="btn btn-primary" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : '✓ Create Product'}
                </button>
              </form>
            </div>
          )}

          {/* Desktop table */}
          <div className="card mobile-hide-on-mobile">
            <div className="card-title">Products</div>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr><th>Name</th><th>SKU</th><th>Price</th><th>Stock</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.sku}</td>
                      <td>฿{p.price?.toLocaleString()}</td>
                      <td>{p.stock}</td>
                      <td><StockBadge product={p} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile product cards */}
          <div className="mobile-card-list">
            {products.map(p => (
              <div key={p.id} className="mobile-card-item">
                <div className="mobile-card-row">
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</span>
                  <StockBadge product={p} />
                </div>
                <div className="mobile-card-row">
                  <span className="mobile-card-label">Price</span>
                  <span style={{ fontWeight: 700, color: '#1a365d' }}>฿{p.price?.toLocaleString()}</span>
                </div>
                <div className="mobile-card-row">
                  <span className="mobile-card-label">Stock</span>
                  <span className="mobile-card-value" style={{ fontWeight: 400 }}>{p.stock} units</span>
                </div>
                <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace', marginTop: 4 }}>{p.sku}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Subscriptions ──────────────────────────────────── */}
      {activeSection === 'subscriptions' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontWeight: 700, color: '#1a365d' }}>{activeSubs.length} active subscriptions</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#38a169' }}>
              ฿{activeSubs.reduce((s, sub) => s + sub.price, 0).toLocaleString()} revenue
            </span>
          </div>

          {/* Desktop table */}
          <div className="card mobile-hide-on-mobile">
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr><th>Member</th><th>Plan</th><th>Price</th><th>Expires</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {activeSubs.map(s => (
                    <tr key={s.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.full_name}</div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{s.email}</div>
                      </td>
                      <td><span className="badge badge-active">{s.plan_type}</span></td>
                      <td>฿{s.price?.toLocaleString()}</td>
                      <td style={{ fontSize: 13 }}>
                        {s.plan_type === 'lifetime' ? '♾️ Never' : s.expires_at ? new Date(s.expires_at).toLocaleDateString('th-TH') : '—'}
                      </td>
                      <td><StatusBadge status={s.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile subscription cards */}
          <div className="mobile-card-list">
            {activeSubs.map(s => (
              <div key={s.id} className="mobile-card-item">
                <div className="mobile-card-row">
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{s.full_name}</span>
                  <span className="badge badge-active">{s.plan_type}</span>
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 6 }}>{s.email}</div>
                <div className="mobile-card-row">
                  <span className="mobile-card-label">Price</span>
                  <span style={{ fontWeight: 700, color: '#1a365d' }}>฿{s.price?.toLocaleString()}</span>
                </div>
                <div className="mobile-card-row">
                  <span className="mobile-card-label">Expires</span>
                  <span className="mobile-card-value" style={{ fontWeight: 400 }}>
                    {s.plan_type === 'lifetime' ? '♾️ Never' : s.expires_at ? new Date(s.expires_at).toLocaleDateString('th-TH') : '—'}
                  </span>
                </div>
              </div>
            ))}
            {activeSubs.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">⭐</div>
                <div className="empty-state-text">ยังไม่มีสมาชิก Active</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
