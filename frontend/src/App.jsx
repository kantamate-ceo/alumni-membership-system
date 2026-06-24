import React, { useState, useEffect } from 'react';
import './App.css';
import { isAuthenticated, setTokens, setUser } from './services/auth';
import { memberApi } from './services/api';
import Layout from './components/Layout';
import MemberForm from './components/MemberForm';
import MemberPortal from './components/MemberPortal';
import Shop from './components/Shop';
import OrderForm from './components/OrderForm';
import SubscriptionForm from './components/SubscriptionForm';
import Analytics from './components/Analytics';
import AdminDashboard from './components/AdminDashboard';

function LoginPage({ onLogin, onRegister }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await memberApi.login(form.email, form.password);
      setTokens(result.accessToken, result.refreshToken);
      setUser(result.member);
      onLogin();
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">🏛️</div>
          <div className="auth-title">เข้าสู่ระบบ</div>
          <div className="auth-subtitle">สมาคมศิษย์เก่าคณะสถาปัตยกรรมศาสตร์ RSU</div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">อีเมล</label>
            <input
              className="form-input"
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="email@example.com"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">รหัสผ่าน</label>
            <input
              className="form-input"
              type="password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder="••••••••"
              required
            />
          </div>
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> กำลังเข้าสู่ระบบ...</> : 'เข้าสู่ระบบ'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button onClick={onRegister} style={{ background: 'none', border: 'none', color: '#2d5a9e', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
            ยังไม่มีบัญชี? สมัครสมาชิก
          </button>
        </div>

        <div style={{ marginTop: 20, padding: '12px 14px', background: '#f0f4ff', borderRadius: 8, fontSize: 13, color: '#374151', border: '1px solid #dbeafe' }}>
          <div style={{ fontWeight: 700, marginBottom: 6, color: '#1a365d' }}>🔑 Demo Admin Account</div>
          <div style={{ marginBottom: 2 }}>Email: <code style={{ background: '#e0e7ff', padding: '1px 6px', borderRadius: 4 }}>admin@alumni.rsu.ac.th</code></div>
          <div>Password: <code style={{ background: '#e0e7ff', padding: '1px 6px', borderRadius: 4 }}>Admin123!</code></div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(isAuthenticated());
  const [showRegister, setShowRegister] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const handleStorage = () => setAuthed(isAuthenticated());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  if (!authed) {
    if (showRegister) {
      return (
        <MemberForm
          onAuthSuccess={() => {
            setAuthed(true);
            setShowRegister(false);
          }}
        />
      );
    }
    return (
      <LoginPage
        onLogin={() => setAuthed(true)}
        onRegister={() => setShowRegister(true)}
      />
    );
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard': return <MemberPortal onTabChange={setActiveTab} />;
      case 'profile': return <MemberPortal onTabChange={setActiveTab} />;
      case 'shop': return <Shop />;
      case 'orders': return <OrderForm />;
      case 'subscription': return <SubscriptionForm />;
      case 'analytics': return <Analytics />;
      case 'admin': return <AdminDashboard />;
      default: return <MemberPortal onTabChange={setActiveTab} />;
    }
  };

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {renderTab()}
    </Layout>
  );
}
