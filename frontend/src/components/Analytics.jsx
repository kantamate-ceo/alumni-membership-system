import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { analyticsApi } from '../services/api';

const COLORS = ['#1a365d', '#c9a227', '#38a169', '#e53e3e', '#3b82f6', '#8b5cf6'];

function StatCard({ label, value, sub, color }) {
  return (
    <div className="stat-card" style={{ borderLeftColor: color || '#1a365d' }}>
      <div className="stat-value" style={{ color: color || '#1a365d' }}>{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

const fmt = (n) => '฿' + (n || 0).toLocaleString('th-TH', { maximumFractionDigits: 0 });

/* Condensed tooltip for mobile */
const MobileTooltip = ({ active, payload, label, formatter }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, padding: '8px 12px', fontSize: 13, boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
      {label && <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>
          {formatter ? formatter(p.value) : p.value}
        </div>
      ))}
    </div>
  );
};

export default function Analytics() {
  const [revenue, setRevenue] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [members, setMembers] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      analyticsApi.getRevenue(),
      analyticsApi.getInventory(),
      analyticsApi.getMembers(),
    ]).then(([r, inv, m]) => {
      setRevenue(r); setInventory(inv); setMembers(m);
    }).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-page"><div className="loading-spinner" /><span>Loading analytics...</span></div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  const revenueBreakdown = [
    { name: 'Orders', value: revenue?.orderRevenue || 0 },
    { name: 'Subscriptions', value: revenue?.subscriptionRevenue || 0 },
  ];

  const gradYearData = (members?.byGraduationYear || []).slice(0, 10).map(d => ({
    year: String(d.graduation_year).slice(-2) + "'",
    fullYear: String(d.graduation_year),
    count: d.count,
  }));

  return (
    <div>
      <h1 className="page-title">📊 Analytics Dashboard</h1>

      {/* Revenue stats — 2×2 on mobile, 4 cols on desktop */}
      <div className="section-title">Revenue Overview</div>
      <div className="grid-4 mb-6">
        <StatCard label="Total Revenue"        value={fmt(revenue?.totalRevenue)}         color="#1a365d" />
        <StatCard label="Order Revenue"        value={fmt(revenue?.orderRevenue)}         color="#38a169" sub={`${revenue?.totalOrders} orders`} />
        <StatCard label="Subscription Revenue" value={fmt(revenue?.subscriptionRevenue)}  color="#c9a227" sub={`${revenue?.totalSubscriptions} active`} />
        <StatCard label="Avg Order Value"      value={fmt(revenue?.averageOrderValue)}    color="#3b82f6" />
      </div>

      {/* Member stats */}
      <div className="section-title">Member Stats</div>
      <div className="grid-4 mb-6">
        <StatCard label="Total Members"        value={members?.total || 0}                color="#1a365d" />
        <StatCard label="Active Members"       value={members?.active || 0}               color="#38a169" />
        <StatCard label="Pending"              value={members?.pending || 0}              color="#d69e2e" />
        <StatCard label="Conversion Rate"      value={`${members?.conversionRate || 0}%`} color="#8b5cf6" />
      </div>

      {/* Charts */}
      <div className="grid-2 mb-6">
        <div className="card">
          <div className="card-title">Revenue by Type</div>
          {revenueBreakdown.every(d => d.value === 0) ? (
            <div className="empty-state" style={{ padding: '24px 0' }}>
              <div className="empty-state-icon" style={{ fontSize: 32 }}>📊</div>
              <div style={{ fontSize: 13, color: '#6b7280' }}>ยังไม่มีข้อมูล</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={revenueBreakdown}
                  cx="50%" cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {revenueBreakdown.map((_, idx) => <Cell key={idx} fill={COLORS[idx]} />)}
                </Pie>
                <Tooltip formatter={fmt} content={<MobileTooltip formatter={fmt} />} />
                <Legend iconType="circle" iconSize={10} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <div className="card-title">Members by Grad Year</div>
          {gradYearData.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 0' }}>
              <div className="empty-state-icon" style={{ fontSize: 32 }}>📊</div>
              <div style={{ fontSize: 13, color: '#6b7280' }}>ยังไม่มีข้อมูล</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={gradYearData} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  content={({ active, payload }) => active && payload?.length ? (
                    <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, padding: '8px 12px', fontSize: 13 }}>
                      <div style={{ fontWeight: 700 }}>{payload[0]?.payload?.fullYear}</div>
                      <div>{payload[0]?.value} คน</div>
                    </div>
                  ) : null}
                />
                <Bar dataKey="count" fill="#1a365d" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Inventory */}
      <div className="section-title">Inventory Status</div>
      {inventory?.outOfStockItems > 0 && (
        <div className="alert alert-error mb-4">⚠ สินค้าหมด {inventory.outOfStockItems} รายการ</div>
      )}
      {inventory?.lowStockItems > 0 && (
        <div className="alert alert-warning mb-4">⚠ สินค้าใกล้หมด {inventory.lowStockItems} รายการ</div>
      )}

      <div className="card mb-6">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Total Units</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#1a365d' }}>{(inventory?.totalUnits || 0).toLocaleString()}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Inventory Value</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#1a365d' }}>{fmt(inventory?.totalValue)}</div>
          </div>
        </div>

        {/* Desktop table */}
        <div className="table-wrapper mobile-hide-on-mobile">
          <table className="table">
            <thead>
              <tr><th>Product</th><th>SKU</th><th>Stock</th><th>Sold</th><th>Status</th></tr>
            </thead>
            <tbody>
              {inventory?.products?.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.sku}</td>
                  <td>{p.stock}</td>
                  <td>{p.total_sold || 0}</td>
                  <td>
                    {p.outOfStock ? <span className="badge badge-cancelled">Out of Stock</span>
                      : p.lowStock ? <span className="badge badge-pending">Low Stock</span>
                      : <span className="badge badge-active">OK</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile inventory cards */}
        <div className="mobile-card-list">
          {inventory?.products?.map(p => (
            <div key={p.id} className="mobile-card-item">
              <div className="mobile-card-row">
                <span style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</span>
                {p.outOfStock ? <span className="badge badge-cancelled">Out</span>
                  : p.lowStock ? <span className="badge badge-pending">Low</span>
                  : <span className="badge badge-active">OK</span>}
              </div>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Stock / Sold</span>
                <span className="mobile-card-value">{p.stock} / {p.total_sold || 0}</span>
              </div>
              <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace' }}>{p.sku}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Subscription breakdown */}
      {members?.bySubscriptionType?.length > 0 && (
        <div className="card">
          <div className="card-title">Active Subscriptions by Type</div>
          <div className="grid-2">
            {members.bySubscriptionType.map(s => (
              <div key={s.plan_type} style={{ padding: '20px 16px', background: '#f9fafb', borderRadius: 10, textAlign: 'center' }}>
                <div style={{ fontSize: 32, fontWeight: 700, color: '#1a365d' }}>{s.count}</div>
                <div style={{ color: '#6b7280', fontSize: 13, marginTop: 4 }}>
                  {s.plan_type === 'lifetime' ? '♾️ Lifetime' : '📅 Annual'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
