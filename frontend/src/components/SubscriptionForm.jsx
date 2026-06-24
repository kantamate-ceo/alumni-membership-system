import React, { useState, useEffect } from 'react';
import { subscriptionApi } from '../services/api';
import { getUser } from '../services/auth';
import { redirectToPayment } from '../services/lineMyShop';

const PLANS = [
  {
    type: 'annual',
    name: 'สมาชิกรายปี',
    price: 1500,
    period: '/ ปี',
    badge: null,
    features: [
      'เข้าร่วมกิจกรรมศิษย์เก่า',
      'รับข่าวสารและวารสาร',
      'ส่วนลดสินค้าในร้านค้า',
      'ใบรับรองสมาชิก',
      'ต่ออายุได้ทุกปี',
    ],
    featured: false,
  },
  {
    type: 'lifetime',
    name: 'สมาชิกตลอดชีพ',
    price: 5000,
    period: 'ชำระครั้งเดียว',
    badge: '⭐ แนะนำ',
    features: [
      'สิทธิ์ทั้งหมดของสมาชิกรายปี',
      'ไม่ต้องต่ออายุ',
      'ส่วนลดพิเศษสำหรับสมาชิกตลอดชีพ',
      'เครื่องหมายสมาชิกพิเศษ',
      'เข้าร่วมงาน Exclusive Events',
    ],
    featured: true,
  },
];

const COMPARE_ROWS = [
  ['เข้าร่วมกิจกรรม', true, true],
  ['รับข่าวสาร', true, true],
  ['ส่วนลดสินค้า', true, true],
  ['ใบรับรองสมาชิก', true, true],
  ['ไม่ต้องต่ออายุ', false, true],
  ['ส่วนลดพิเศษ Lifetime', false, true],
  ['Exclusive Events', false, true],
];

export default function SubscriptionForm() {
  const user = getUser();
  const [currentSub, setCurrentSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    subscriptionApi.getMemberSubscriptions(user.id)
      .then(r => {
        const active = r.subscriptions?.find(s => s.status === 'active');
        setCurrentSub(active || null);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const handleSubscribe = async (planType) => {
    setSubscribing(planType);
    setError('');
    try {
      const result = await subscriptionApi.create(user.id, planType);
      setSuccess(`สั่งซื้อแผน ${planType === 'lifetime' ? 'ตลอดชีพ' : 'รายปี'} สำเร็จ! กำลังนำคุณไปยังหน้าชำระเงิน...`);
      if (result.paymentUrl) setTimeout(() => redirectToPayment(result.paymentUrl), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubscribing(null);
    }
  };

  if (loading) return <div className="loading-page"><div className="loading-spinner" /><span>Loading...</span></div>;

  return (
    <div>
      <h1 className="page-title">⭐ แผนสมาชิก</h1>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {currentSub && (
        <div className="alert alert-success" style={{ marginBottom: 20 }}>
          ✓ คุณมีสมาชิก
          <strong>{currentSub.plan_type === 'lifetime' ? 'ตลอดชีพ' : 'รายปี'}</strong>
          ที่ใช้งานอยู่
          {currentSub.expires_at && currentSub.plan_type !== 'lifetime' &&
            ` — หมดอายุ: ${new Date(currentSub.expires_at).toLocaleDateString('th-TH')}`
          }
        </div>
      )}

      {/* Plan cards — stacked vertically on mobile, 2 cols on desktop */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, maxWidth: 720, margin: '0 auto 32px' }}>
        {PLANS.map(plan => (
          <div key={plan.type} className={`plan-card ${plan.featured ? 'featured' : ''}`}>
            {plan.badge && <div className="plan-badge">{plan.badge}</div>}
            <div className="plan-name">{plan.name}</div>
            <div className="plan-price">฿{plan.price.toLocaleString()}</div>
            <div className="plan-period">{plan.period}</div>
            <ul className="plan-features">
              {plan.features.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
            <button
              className={`btn btn-block btn-lg ${plan.featured ? 'btn-accent' : 'btn-primary'}`}
              disabled={!!currentSub || subscribing === plan.type}
              onClick={() => handleSubscribe(plan.type)}
            >
              {subscribing === plan.type
                ? <><span className="spinner" /> กำลังดำเนินการ...</>
                : currentSub
                ? 'มีสมาชิกอยู่แล้ว'
                : 'สมัครเลย'
              }
            </button>
          </div>
        ))}
      </div>

      {/* Comparison table */}
      <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
        <div className="card-title">เปรียบเทียบแผน</div>
        <div className="table-wrapper">
          <table className="table" style={{ minWidth: 0 }}>
            <thead>
              <tr>
                <th>สิทธิประโยชน์</th>
                <th style={{ textAlign: 'center' }}>รายปี<br/><span style={{ fontSize: 11, fontWeight: 400, textTransform: 'none' }}>฿1,500</span></th>
                <th style={{ textAlign: 'center', color: '#c9a227' }}>ตลอดชีพ<br/><span style={{ fontSize: 11, fontWeight: 400, textTransform: 'none' }}>฿5,000</span></th>
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map(([label, annual, lifetime]) => (
                <tr key={label}>
                  <td style={{ fontSize: 13 }}>{label}</td>
                  <td style={{ textAlign: 'center', fontSize: 16 }}>{annual ? '✓' : <span style={{ color: '#d1d5db' }}>—</span>}</td>
                  <td style={{ textAlign: 'center', fontSize: 16, color: '#c9a227', fontWeight: 700 }}>{lifetime ? '✓' : <span style={{ color: '#d1d5db' }}>—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
