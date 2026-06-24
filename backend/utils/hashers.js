const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const SALT_ROUNDS = 12;

const hashPassword = async (password) => bcrypt.hash(password, SALT_ROUNDS);

const verifyPassword = async (password, hash) => bcrypt.compare(password, hash);

const generateVerificationToken = () => crypto.randomBytes(32).toString('hex');

const generateId = () => uuidv4();

const generateOrderRef = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${timestamp}-${random}`;
};

const generateWebhookSignature = (payload, secret) => {
  return crypto
    .createHmac('sha256', secret)
    .update(typeof payload === 'string' ? payload : JSON.stringify(payload))
    .digest('hex');
};

const verifyWebhookSignature = (payload, signature, secret) => {
  const expected = generateWebhookSignature(payload, secret);
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
};

module.exports = {
  hashPassword,
  verifyPassword,
  generateVerificationToken,
  generateId,
  generateOrderRef,
  generateWebhookSignature,
  verifyWebhookSignature,
};
