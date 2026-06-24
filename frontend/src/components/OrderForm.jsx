import React, { useEffect, useState } from 'react';
import { orderApi } from '../services/api';
import { getUser, isAdmin } from '../services/auth';

function StatusBadge({ status }) {
  const cls = (status || 'pending').replace(/_/g, '-');
  return <span className={`badge badge-${cls}`}>{status}</span>;
}

const STATUS_TRANSITIONS = {
  pending_payment: ['cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const STATUS_LABELS_TH = {
  pending_payment: 'รอชำระเงิน',
  paid: 'ชำระแล้ว',
  shipped: 'จัดส่งแล้ว',
  delivered: 'ส่งถึงแล้ว',
  cancelled: 'ยกเลิก',
};

function OrderCard({ order, admin, updatingId, onStatusUpdate }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card" style={{ marginBottom: 12 }}>
      {/* Header row — always visible */}
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: 'pointer', gap: 8 }}
        onClick={() => setExpanded(e => !e)}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 14, color: '#1a365d', marginBottom: 2 }}>
            {order.order_ref}
          </div>
          <div style={{ color: '#6b7280', fontSize: 12 }}>
            {new Date(order.created_at).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <span style={{ fontWeight: 700, fontSize: 17, color: '#1a365d' }}>฿{order.total?.toLocaleString()}</span>
          <StatusBadge status={order.status} />
          <span style={{ color: '#6b7280', fontSize: 16, userSelect: 'none' }}>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div style={{ marginTop: 14, borderTop: '1px solid #e5e7eb', paddingTop: 14 }}>
          {order.items && order.items.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                รายการสินค้า
              </div>
              <ul className="order-items">
                {order.items.map((item, i) => (
                  <li key={i} className="order-item">
                    <span style={{ flex: 1, minWidth: 0 }}>{item.product_name} <span style={{ color: '#6b7280' }}>×{item.quantity}</span></span>
                    <span style={{ flexShrink: 0, fontWeight: 600 }}>฿{item.subtotal?.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
              <div className="order-total"><span>ยอดรวม</span><span>฿{order.total?.toLocaleString()}</span></div>
            </div>
          )}

          {order.shipped_at && (
            <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>
              🚚 จัดส่งเมื่อ: {new Date(order.shipped_at).toLocaleDateString('th-TH')}
            </div>
          )}
          {order.delivered_at && (
            <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>
              ✅ ส่งถึงเมื่อ: {new Date(order.delivered_at).toLocaleDateString('th-TH')}
            </div>
          )}

          {admin && STATUS_TRANSITIONS[order.status]?.length > 0 && (
            <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#6b7280' }}>อัปเดตสถานะ:</span>
              {STATUS_TRANSITIONS[order.status].map(newStatus => (
                <button
                  key={newStatus}
                  className={`btn btn-sm ${newStatus === 'cancelled' ? 'btn-danger' : 'btn-primary'}`}
                  disabled={updatingId === order.id}
                  onClick={() => onStatusUpdate(order.id, newStatus)}
                >
                  {updatingId === order.id ? '...' : newStatus}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrderForm() {
  const user = getUser();
  const admin = isAdmin();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    if (!user?.id) return;
    orderApi.getMemberOrders(user.id)
      .then(r => setOrders(r.orders))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const handleStatusUpdate = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      await orderApi.updateStatus(orderId, newStatus);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = filterStatus === 'all' ? orders : orders.filter(o => o.status === filterStatus);

  if (loading) return <div className="loading-page"><div className="loading-spinner" /><span>Loading orders...</span></div>;

  const statusCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <h1 className="page-title">📦 คำสั่งซื้อของฉัน</h1>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Summary chips */}
      {orders.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <button
            className={`btn btn-sm ${filterStatus === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterStatus('all')}
          >
            ทั้งหมด ({orders.length})
          </button>
          {Object.entries(statusCounts).map(([status, count]) => (
            <button
              key={status}
              className={`btn btn-sm ${filterStatus === status ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterStatus(status)}
            >
              {STATUS_LABELS_TH[status] || status} ({count})
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <div className="empty-state-text">
            {filterStatus === 'all' ? 'ยังไม่มีคำสั่งซื้อ' : 'ไม่มีคำสั่งซื้อในสถานะนี้'}
          </div>
        </div>
      ) : (
        <div>
          {filtered.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              admin={admin}
              updatingId={updatingId}
              onStatusUpdate={handleStatusUpdate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
