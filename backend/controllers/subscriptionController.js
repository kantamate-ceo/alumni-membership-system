const { getDb } = require('../config/database');
const { generateId, generateOrderRef } = require('../utils/hashers');
const { SUBSCRIPTION_PLANS, SUBSCRIPTION_STATUS, MEMBER_STATUS, ERROR_CODES } = require('../utils/constants');
const { createError } = require('../middleware/errorHandler');
const memberService = require('../services/memberService');
const lineMyShopService = require('../services/lineMyShopService');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

const createSubscription = async (req, res, next) => {
  try {
    const { memberId, planType } = req.body;
    const plan = SUBSCRIPTION_PLANS[planType];
    if (!plan) {
      throw createError('Invalid plan type', 400, ERROR_CODES.VALIDATION_ERROR);
    }

    const member = memberService.getMemberById(memberId);
    if (!member) throw createError('Member not found', 404, ERROR_CODES.MEMBER_NOT_FOUND);
    if (member.status !== MEMBER_STATUS.ACTIVE) {
      throw createError('Member account must be active', 400, ERROR_CODES.MEMBER_NOT_ACTIVE);
    }

    const db = getDb();
    const existing = db.prepare(`
      SELECT id FROM subscriptions
      WHERE member_id = ? AND status = 'active'
    `).get(memberId);
    if (existing) {
      throw createError('Member already has an active subscription', 409, ERROR_CODES.SUBSCRIPTION_EXISTS);
    }

    const id = generateId();
    const orderRef = generateOrderRef();

    let lmsOrderId = null;
    let paymentUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/mock-payment?ref=${orderRef}`;

    try {
      const lmsResult = await lineMyShopService.createOrder({
        customerId: member.line_my_shop_customer_id,
        items: [{ name: plan.label, price: plan.price, quantity: 1, sku: `MEMB-${planType.toUpperCase()}` }],
        orderRef,
        metadata: { type: 'subscription', planType, memberId },
      });
      lmsOrderId = lmsResult.orderId;
      if (lmsResult.paymentUrl) paymentUrl = lmsResult.paymentUrl;
    } catch (lmsErr) {
      logger.error('Line My Shop order creation failed', { error: lmsErr.message });
    }

    db.prepare(`
      INSERT INTO subscriptions (id, member_id, plan_type, status, price, auto_renew, line_my_shop_order_id, idempotency_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, memberId, planType, SUBSCRIPTION_STATUS.PENDING, plan.price, plan.autoRenew ? 1 : 0, lmsOrderId, orderRef);

    res.status(201).json({
      success: true,
      subscription: { id, memberId, planType, status: SUBSCRIPTION_STATUS.PENDING, price: plan.price },
      lineMyShopOrderId: lmsOrderId,
      paymentUrl,
    });
  } catch (err) {
    next(err);
  }
};

const handleWebhook = async (req, res, next) => {
  try {
    const { orderId, status, paymentMethod, event } = req.body;
    const lmsOrderId = orderId || req.body.lineMyShopOrderId;

    const db = getDb();
    const subscription = db.prepare(`
      SELECT s.*, m.email, m.full_name, m.id as member_id, m.line_my_shop_customer_id
      FROM subscriptions s
      JOIN members m ON s.member_id = m.id
      WHERE s.line_my_shop_order_id = ? OR s.idempotency_key = ?
    `).get(lmsOrderId, req.idempotencyKey || lmsOrderId);

    if (!subscription) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }

    if (subscription.status === SUBSCRIPTION_STATUS.ACTIVE) {
      return res.json({ success: true, message: 'Already processed' });
    }

    if (['completed', 'paid', 'payment.received'].includes(status || event)) {
      const plan = SUBSCRIPTION_PLANS[subscription.plan_type];
      const now = new Date();
      const expiresAt = new Date(now.getTime() + plan.duration * 24 * 60 * 60 * 1000);

      db.prepare(`
        UPDATE subscriptions
        SET status = ?, payment_method = ?, starts_at = ?, expires_at = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(SUBSCRIPTION_STATUS.ACTIVE, paymentMethod || 'line_my_shop', now.toISOString(), expiresAt.toISOString(), subscription.id);

      try {
        const tag = `subscriber_${subscription.plan_type}`;
        await lineMyShopService.addCustomerTag(subscription.line_my_shop_customer_id, tag);
      } catch (tagErr) {
        logger.error('Failed to add customer tag', { error: tagErr.message });
      }

      try {
        await emailService.sendSubscriptionConfirmationEmail(
          { email: subscription.email, full_name: subscription.full_name },
          { ...subscription, expires_at: expiresAt.toISOString() }
        );
      } catch (emailErr) {
        logger.error('Failed to send subscription email', { error: emailErr.message });
      }
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

const getActiveSubscriptions = async (req, res, next) => {
  try {
    const db = getDb();
    const subscriptions = db.prepare(`
      SELECT s.*, m.email, m.full_name
      FROM subscriptions s
      JOIN members m ON s.member_id = m.id
      WHERE s.status = 'active'
      ORDER BY s.created_at DESC
    `).all();

    const revenue = subscriptions.reduce((sum, s) => sum + s.price, 0);

    res.json({ success: true, subscriptions, total: subscriptions.length, revenue });
  } catch (err) {
    next(err);
  }
};

const getMemberSubscriptions = async (req, res, next) => {
  try {
    const { memberId } = req.params;
    const db = getDb();
    const subscriptions = db.prepare(`
      SELECT * FROM subscriptions WHERE member_id = ? ORDER BY created_at DESC
    `).all(memberId);

    res.json({ success: true, subscriptions });
  } catch (err) {
    next(err);
  }
};

module.exports = { createSubscription, handleWebhook, getActiveSubscriptions, getMemberSubscriptions };
