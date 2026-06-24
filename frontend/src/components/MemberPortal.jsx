import React, { useEffect, useState } from 'react';
import { memberApi, subscriptionApi, orderApi } from '../services/api';
import { getUser } from '../services/auth';

function StatusBadge({ status }) {
  const cls = (status || 'pending').replace(/_/g, '-');
  return <span className={`badge badge-${cls}`}>{status}</span>;
}

function OrderCardMobile({ order }) {
  return (
    <div className="mobile-card-item">
      <div className="mobile-card-row">
        <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#1a365d' }}>{order.order_ref}</span>
        <StatusBadge status={order.status} />
      </div>
      <div className="mobile-card-row">
        <span className="mobile-card-label">วันที่</span>
        <span className="mobile-card-value" style={{ fontWeight: 400 }}>
          {new Date(order.created_at).toLocaleDateString('th-TH')}
        </span>
      </div>
      <div className="mobile-card-row">
        <span className="mobile-card-label">รายการ</span>
        <span className="mobile-card-value" style={{ fontWeight: 400, fontSize: 12 }}>
          {order.items_summary || `${order.items?.length || 0} items`}
        </span>
      </div>
      <div className="mobile-card-row" style={{ marginTop: 4, borderTop: '1px solid #f3f4f6', paddingTop: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 15 }}>ยอดรวม</span>
        <span style={{ fontWeight: 700, fontSize: 17, color: '#1a365d' }}>฿{order.total?.toLocaleString()}</span>
      </div>
    </div>
  );
}

export default function MemberPortal({ onTabChange }) {
  const user = getUser();
  const [profile, setProfile] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      memberApi.getProfile(user.id),
      subscriptionApi.getMemberSubscriptions(user.id),
      orderApi.getMemberOrders(user.id),
    ]).then(([p, s, o]) => {
      setProfile(p.member);
      setSubscriptions(s.subscriptions);
      setOrders(o.orders.slice(0, 5));
    }).catch(console.error).finally(() => setLoading(false));
  }, [user?.id]);

  const handleEditSave = async () => {
    setSaveLoading(true);
    try {
      const updated = await memberApi.updateProfile(user.id, editForm);
      setProfile(updated.member || updated);
      setEditing(false);
      setSaveMsg('Profile updated successfully');
      setTimeout(() => setSaveMsg(''), 3000);
    } catch (err) {
      setSaveMsg('Error: ' + err.message);
    } finally {
      setSaveLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="loading-spinner" /><span>Loading profile...</span></div>;
  }

  const activeSubscription = subscriptions.find(s => s.status === 'active');

  return (
    <div>
      <h1 className="page-title">สวัสดี, คุณ{profile?.fullName || profile?.full_name} 👋</h1>

      {saveMsg && (
        <div className={`alert ${saveMsg.startsWith('Error') ? 'alert-error' : 'alert-success'}`}>{saveMsg}</div>
      )}

      <div className="grid-2 mb-6">
        {/* Profile card */}
        <div className="card">
          <div className="card-title">👤 ข้อมูลส่วนตัว</div>
          {editing ? (
            <div>
              <div className="form-group">
                <label className="form-label">เบอร์โทรศัพท์</label>
                <input
                  className="form-input"
                  type="tel"
                  defaultValue={profile?.phone}
                  onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">ที่อยู่</label>
                <textarea
                  className="form-input"
                  rows={3}
                  style={{ resize: 'vertical', minHeight: 80 }}
                  defaultValue={profile?.address}
                  onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))}
                />
              </div>
              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm" onClick={handleEditSave} disabled={saveLoading}>
                  {saveLoading ? 'Saving...' : '✓ Save'}
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                {[
                  ['📧 อีเมล',    profile?.email],
                  ['👤 ชื่อ',      profile?.fullName || profile?.full_name],
                  ['📱 เบอร์โทร',  profile?.phone],
                  ['🎓 ปีที่จบ',   profile?.graduationYear || profile?.graduation_year],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <span style={{ color: '#6b7280', fontSize: 13, minWidth: 90, flexShrink: 0 }}>{label}</span>
                    <span style={{ fontSize: 14, wordBreak: 'break-word' }}>{value}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: '#6b7280', fontSize: 13, minWidth: 90 }}>สถานะ</span>
                  <StatusBadge status={profile?.status} />
                </div>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => { setEditing(true); setEditForm({}); }}
              >
                ✏️ Edit Profile
              </button>
            </div>
          )}
        </div>

        {/* Subscription card */}
        <div className="card">
          <div className="card-title">⭐ สถานะสมาชิก</div>
          {activeSubscription ? (
            <div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#1a365d', lineHeight: 1.3 }}>
                  {activeSubscription.plan_type === 'lifetime' ? 'สมาชิกตลอดชีพ' : 'สมาชิกรายปี'}
                </div>
                <div style={{ color: '#6b7280', fontSize: 13, marginTop: 4 }}>
                  {activeSubscription.plan_type === 'lifetime'
                    ? 'ไม่มีวันหมดอายุ'
                    : `หมดอายุ: ${new Date(activeSubscription.expires_at).toLocaleDateString('th-TH')}`
                  }
                </div>
              </div>
              <StatusBadge status={activeSubscription.status} />
              <div style={{ marginTop: 12, padding: '10px 12px', background: '#d1fae5', borderRadius: 8, fontSize: 13, color: '#065f46' }}>
                ✓ คุณเป็นสมาชิกที่ได้รับสิทธิครบถ้วน
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 14, lineHeight: 1.5 }}>
                ยังไม่มีการสมัครสมาชิก<br/>
                <small>สมัครเพื่อรับสิทธิพิเศษ</small>
              </div>
              <button className="btn btn-accent btn-block" onClick={() => onTabChange('subscription')}>
                ⭐ สมัครสมาชิกตอนนี้
              </button>
            </div>
          )}

          {subscriptions.length > 1 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 6, fontWeight: 600 }}>ประวัติ</div>
              {subscriptions.slice(0, 3).map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, padding: '5px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <span style={{ color: '#374151' }}>{s.plan_type}</span>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent orders */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>📦 คำสั่งซื้อล่าสุด</div>
          <button className="btn btn-secondary btn-sm" onClick={() => onTabChange('orders')}>ดูทั้งหมด</button>
        </div>

        {orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <div className="empty-state-text">ยังไม่มีคำสั่งซื้อ</div>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="table-wrapper mobile-hide-on-mobile">
              <table className="table">
                <thead>
                  <tr><th>Order Ref</th><th>วันที่</th><th>รายการ</th><th>ยอดรวม</th><th>สถานะ</th></tr>
                </thead>
                <tbody>
                  {orders.map(order => (
                    <tr key={order.id}>
                      <td style={{ fontFamily: 'monospace', fontSize: 13 }}>{order.order_ref}</td>
                      <td>{new Date(order.created_at).toLocaleDateString('th-TH')}</td>
                      <td style={{ fontSize: 13, color: '#6b7280' }}>{order.items_summary || `${order.items?.length || 0} items`}</td>
                      <td>฿{order.total?.toLocaleString()}</td>
                      <td><StatusBadge status={order.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile cards */}
            <div className="mobile-card-list">
              {orders.map(order => <OrderCardMobile key={order.id} order={order} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
