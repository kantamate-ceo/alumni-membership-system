const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const createTransporter = () => {
  if (process.env.NODE_ENV === 'test') {
    return { sendMail: async (opts) => ({ messageId: 'test-' + Date.now(), ...opts }) };
  }
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

const FROM = process.env.EMAIL_FROM || 'Alumni Association <noreply@alumni.rsu.ac.th>';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const sendVerificationEmail = async (member, token) => {
  const verifyUrl = `${FRONTEND_URL}/verify?token=${token}`;
  const transporter = createTransporter();

  const info = await transporter.sendMail({
    from: FROM,
    to: member.email,
    subject: 'ยืนยันการสมัครสมาชิก - สมาคมศิษย์เก่าคณะสถาปัตยกรรมศาสตร์ มหาวิทยาลัยรังสิต',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1a365d; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">สมาคมศิษย์เก่า</h1>
          <p style="margin: 5px 0;">คณะสถาปัตยกรรมศาสตร์ มหาวิทยาลัยรังสิต</p>
        </div>
        <div style="padding: 30px; background-color: #f9f9f9;">
          <h2>สวัสดี คุณ${member.full_name}</h2>
          <p>ขอบคุณที่สมัครสมาชิกกับเรา กรุณากดปุ่มด้านล่างเพื่อยืนยันอีเมลของคุณ</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verifyUrl}"
               style="background-color: #1a365d; color: white; padding: 14px 28px;
                      text-decoration: none; border-radius: 6px; font-size: 16px;">
              ยืนยันอีเมล
            </a>
          </div>
          <p style="color: #666; font-size: 14px;">ลิงก์นี้จะหมดอายุใน 24 ชั่วโมง</p>
          <p style="color: #666; font-size: 14px;">หากคุณไม่ได้สมัครสมาชิก กรุณาเพิกเฉยต่ออีเมลนี้</p>
        </div>
        <div style="background-color: #e2e8f0; padding: 15px; text-align: center; font-size: 12px; color: #666;">
          <p>Token: <code>${token}</code></p>
        </div>
      </div>
    `,
  });

  logger.info('Verification email sent', { to: member.email, messageId: info.messageId });
  return info;
};

const sendSubscriptionConfirmationEmail = async (member, subscription) => {
  const transporter = createTransporter();
  const planLabel = subscription.plan_type === 'lifetime' ? 'ตลอดชีพ' : 'รายปี';

  await transporter.sendMail({
    from: FROM,
    to: member.email,
    subject: 'ยืนยันการชำระเงินสมาชิก - สมาคมศิษย์เก่า RSU Architecture',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1a365d; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">ชำระเงินสำเร็จ ✓</h1>
        </div>
        <div style="padding: 30px;">
          <h2>สวัสดี คุณ${member.full_name}</h2>
          <p>การชำระเงินค่าสมาชิก<strong>${planLabel}</strong>ของคุณสำเร็จแล้ว</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>ประเภทสมาชิก</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${planLabel}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>จำนวนเงิน</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">฿${subscription.price.toLocaleString()}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>วันหมดอายุ</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${subscription.plan_type === 'lifetime' ? 'ตลอดชีพ' : new Date(subscription.expires_at).toLocaleDateString('th-TH')}</td></tr>
          </table>
          <p>ขอบคุณที่สนับสนุนสมาคมศิษย์เก่าของเรา</p>
        </div>
      </div>
    `,
  });
};

const sendOrderConfirmationEmail = async (member, order, items) => {
  const transporter = createTransporter();
  const itemsHtml = items.map(i =>
    `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${i.product_name}</td><td style="padding:8px;border-bottom:1px solid #eee;">${i.quantity}</td><td style="padding:8px;border-bottom:1px solid #eee;">฿${i.subtotal.toLocaleString()}</td></tr>`
  ).join('');

  await transporter.sendMail({
    from: FROM,
    to: member.email,
    subject: `ยืนยันคำสั่งซื้อ #${order.order_ref}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1a365d; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">คำสั่งซื้อสำเร็จ ✓</h1>
        </div>
        <div style="padding: 30px;">
          <h2>คำสั่งซื้อ #${order.order_ref}</h2>
          <table style="width:100%;border-collapse:collapse;">
            <thead><tr style="background:#f5f5f5;"><th style="padding:8px;text-align:left;">สินค้า</th><th>จำนวน</th><th>ราคา</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
            <tfoot><tr><td colspan="2" style="padding:8px;text-align:right;font-weight:bold;">รวม</td><td style="padding:8px;font-weight:bold;">฿${order.total.toLocaleString()}</td></tr></tfoot>
          </table>
        </div>
      </div>
    `,
  });
};

const sendOrderStatusEmail = async (member, order) => {
  const transporter = createTransporter();
  const statusMap = { shipped: 'จัดส่งแล้ว', delivered: 'ส่งถึงแล้ว', cancelled: 'ยกเลิกแล้ว' };

  await transporter.sendMail({
    from: FROM,
    to: member.email,
    subject: `อัปเดตสถานะคำสั่งซื้อ #${order.order_ref}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px;">
        <h2>คำสั่งซื้อ #${order.order_ref}</h2>
        <p>สถานะของคำสั่งซื้อได้รับการอัปเดตเป็น: <strong>${statusMap[order.status] || order.status}</strong></p>
      </div>
    `,
  });
};

module.exports = {
  sendVerificationEmail,
  sendSubscriptionConfirmationEmail,
  sendOrderConfirmationEmail,
  sendOrderStatusEmail,
};
