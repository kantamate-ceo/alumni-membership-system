const crypto = require('crypto');
const { getDb } = require('../config/database');
const { generateId } = require('../utils/hashers');
const logger = require('../utils/logger');

const WEBHOOK_SECRET = process.env.LINE_MY_SHOP_WEBHOOK_SECRET || 'dev-webhook-secret';
const MAX_TIMESTAMP_DIFF_MS = 5 * 60 * 1000; // 5 minutes

const validateWebhookSignature = (req, res, next) => {
  const signature = req.headers['x-line-signature'] || req.headers['x-webhook-signature'];
  const timestamp = req.headers['x-timestamp'];
  const idempotencyKey = req.headers['x-idempotency-key'];

  if (!signature) {
    return res.status(401).json({ success: false, error: 'Missing webhook signature' });
  }

  if (timestamp) {
    const diff = Math.abs(Date.now() - parseInt(timestamp));
    if (diff > MAX_TIMESTAMP_DIFF_MS) {
      return res.status(401).json({ success: false, error: 'Webhook timestamp too old' });
    }
  }

  const rawBody = JSON.stringify(req.body);
  const expectedSig = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  let isValid = false;
  try {
    const sigBuffer = Buffer.from(signature.replace('sha256=', ''), 'hex');
    const expectedBuffer = Buffer.from(expectedSig, 'hex');
    isValid = sigBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(sigBuffer, expectedBuffer);
  } catch {
    isValid = false;
  }

  if (!isValid && process.env.NODE_ENV === 'production') {
    logger.warn('Invalid webhook signature', { signature, url: req.url });
    return res.status(401).json({ success: false, error: 'Invalid webhook signature' });
  }

  if (idempotencyKey) {
    req.idempotencyKey = idempotencyKey;
  }

  logWebhook(req);
  next();
};

const logWebhook = (req) => {
  try {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO webhook_logs (id, source, event_type, payload, status)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(
      generateId(),
      'line_my_shop',
      req.body?.event || req.body?.type,
      JSON.stringify(req.body),
      'received'
    );
  } catch (err) {
    logger.error('Failed to log webhook', { error: err.message });
  }
};

module.exports = { validateWebhookSignature };
