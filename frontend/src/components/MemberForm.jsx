import React, { useState } from 'react';
import { memberApi } from '../services/api';
import { setTokens, setUser } from '../services/auth';

const currentYear = new Date().getFullYear();
const years = Array.from({ length: currentYear - 1959 }, (_, i) => currentYear - i);

function RegisterForm({ onSuccess, onSwitchToLogin }) {
  const [form, setForm] = useState({ email: '', fullName: '', phone: '+66', graduationYear: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [, setVerificationToken] = useState('');

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await memberApi.register(form);
      setVerificationToken(result.verificationToken || '');
      onSuccess(form.email, result.verificationToken);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">🏛️</div>
          <div className="auth-title">สมัครสมาชิก</div>
          <div className="auth-subtitle">สมาคมศิษย์เก่าคณะสถาปัตยกรรมศาสตร์ RSU</div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">อีเมล *</label>
            <input className="form-input" type="email" inputMode="email" autoComplete="email" name="email" value={form.email} onChange={handleChange} placeholder="email@example.com" required />
          </div>
          <div className="form-group">
            <label className="form-label">ชื่อ-นามสกุล *</label>
            <input className="form-input" type="text" name="fullName" value={form.fullName} onChange={handleChange} placeholder="สมศักดิ์ สิริสนิท" required />
          </div>
          <div className="form-group">
            <label className="form-label">เบอร์โทรศัพท์ (รูปแบบ +66XXXXXXXXX) *</label>
            <input className="form-input" type="tel" inputMode="tel" autoComplete="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+66812345678" required />
          </div>
          <div className="form-group">
            <label className="form-label">ปีที่จบการศึกษา *</label>
            <select className="form-input form-select" name="graduationYear" value={form.graduationYear} onChange={handleChange} required>
              <option value="">-- เลือกปี --</option>
              {years.map(y => <option key={y} value={y}>{y} (พ.ศ. {y + 543})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">รหัสผ่าน *</label>
            <input className="form-input" type="password" name="password" value={form.password} onChange={handleChange} placeholder="อย่างน้อย 8 ตัวอักษร" required />
          </div>
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> กำลังสมัคร...</> : 'สมัครสมาชิก'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 14 }}>
          มีบัญชีแล้ว?{' '}
          <button onClick={onSwitchToLogin} style={{ background: 'none', border: 'none', color: '#2d5a9e', cursor: 'pointer', fontWeight: 600 }}>
            เข้าสู่ระบบ
          </button>
        </p>
      </div>
    </div>
  );
}

function VerifyForm({ email, prefillToken, onSuccess, onBack }) {
  const [token, setToken] = useState(prefillToken || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await memberApi.verify(token);
      setTokens(result.accessToken, result.refreshToken);
      setUser({ id: result.member.id, email: result.member.email, fullName: result.member.fullName, role: 'member' });
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">✉️</div>
          <div className="auth-title">ยืนยันอีเมล</div>
          <div className="auth-subtitle">กรุณาตรวจสอบอีเมล {email} และวาง verification token</div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          ในโหมด Development: token จะแสดงในหน้าต่างนี้หรือในระบบ
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Verification Token</label>
            <textarea
              className="form-input"
              value={token}
              onChange={e => setToken(e.target.value)}
              rows={3}
              placeholder="วาง token ที่ได้รับจากอีเมล..."
              required
              style={{ resize: 'vertical' }}
            />
          </div>
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> กำลังยืนยัน...</> : 'ยืนยันบัญชี'}
          </button>
        </form>
        <button onClick={onBack} className="btn btn-secondary btn-block" style={{ marginTop: 12 }}>กลับ</button>
      </div>
    </div>
  );
}

export default function MemberForm({ onAuthSuccess }) {
  const [stage, setStage] = useState('register');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [prefillToken, setPrefillToken] = useState('');

  if (stage === 'verify') {
    return (
      <VerifyForm
        email={registeredEmail}
        prefillToken={prefillToken}
        onSuccess={onAuthSuccess}
        onBack={() => setStage('register')}
      />
    );
  }

  return (
    <RegisterForm
      onSuccess={(email, token) => {
        setRegisteredEmail(email);
        setPrefillToken(token || '');
        setStage('verify');
      }}
      onSwitchToLogin={() => setStage('login_redirect')}
    />
  );
}

export { VerifyForm };
