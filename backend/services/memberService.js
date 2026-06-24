const { getDb } = require('../config/database');
const { generateId, hashPassword, generateVerificationToken } = require('../utils/hashers');
const { MEMBER_STATUS, ERROR_CODES } = require('../utils/constants');
const { createError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const TOKEN_EXPIRY_HOURS = 24;

const createMember = async ({ email, fullName, phone, graduationYear, password }) => {
  const db = getDb();

  const existing = db.prepare('SELECT id FROM members WHERE email = ?').get(email);
  if (existing) {
    throw createError('Email already registered', 409, ERROR_CODES.DUPLICATE_EMAIL, { email });
  }

  const id = generateId();
  const passwordHash = await hashPassword(password);
  const token = generateVerificationToken();
  const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000).toISOString();

  const insertMember = db.prepare(`
    INSERT INTO members (id, email, password_hash, full_name, phone, graduation_year, status, role)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertToken = db.prepare(`
    INSERT INTO verification_tokens (id, member_id, token, expires_at)
    VALUES (?, ?, ?, ?)
  `);

  const transaction = db.transaction(() => {
    insertMember.run(id, email, passwordHash, fullName, phone, graduationYear, MEMBER_STATUS.PENDING, 'member');
    insertToken.run(generateId(), id, token, expiresAt);
  });

  transaction();
  logger.info('Member created', { memberId: id, email });
  return { id, email, fullName, token };
};

const verifyMember = (token) => {
  const db = getDb();
  const tokenRow = db.prepare(`
    SELECT vt.*, m.id as member_id, m.email, m.full_name, m.status
    FROM verification_tokens vt
    JOIN members m ON vt.member_id = m.id
    WHERE vt.token = ? AND vt.used = 0
  `).get(token);

  if (!tokenRow) {
    throw createError('Invalid verification token', 400, ERROR_CODES.INVALID_TOKEN);
  }

  if (new Date(tokenRow.expires_at) < new Date()) {
    throw createError('Verification token has expired', 400, ERROR_CODES.TOKEN_EXPIRED);
  }

  const update = db.transaction(() => {
    db.prepare('UPDATE members SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(MEMBER_STATUS.ACTIVE, tokenRow.member_id);
    db.prepare('UPDATE verification_tokens SET used = 1 WHERE id = ?')
      .run(tokenRow.id);
  });

  update();
  return getMemberById(tokenRow.member_id);
};

const getMemberById = (id) => {
  const db = getDb();
  const member = db.prepare(`
    SELECT id, email, full_name, phone, graduation_year, status, role,
           profile_photo, address, line_my_shop_customer_id, created_at, updated_at
    FROM members WHERE id = ?
  `).get(id);
  return member;
};

const getMemberByEmail = (email) => {
  const db = getDb();
  return db.prepare('SELECT * FROM members WHERE email = ?').get(email);
};

const updateMember = (id, updates) => {
  const db = getDb();
  const allowed = ['phone', 'profile_photo', 'address'];
  const fields = [];
  const values = [];

  for (const [key, val] of Object.entries(updates)) {
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    if (allowed.includes(snakeKey)) {
      fields.push(`${snakeKey} = ?`);
      values.push(val);
    }
  }

  if (!fields.length) return getMemberById(id);

  fields.push('updated_at = CURRENT_TIMESTAMP');
  values.push(id);

  db.prepare(`UPDATE members SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getMemberById(id);
};

const getAllMembers = ({ status, graduationYear, limit = 50, offset = 0, sortBy = 'created_at', order = 'DESC' } = {}) => {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (status) { conditions.push('status = ?'); params.push(status); }
  if (graduationYear) { conditions.push('graduation_year = ?'); params.push(graduationYear); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const allowedSort = ['created_at', 'email', 'full_name', 'graduation_year'];
  const sortField = allowedSort.includes(sortBy) ? sortBy : 'created_at';
  const sortOrder = order === 'ASC' ? 'ASC' : 'DESC';

  const members = db.prepare(`
    SELECT id, email, full_name, phone, graduation_year, status, role,
           profile_photo, created_at, updated_at
    FROM members ${where}
    ORDER BY ${sortField} ${sortOrder}
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  const total = db.prepare(`SELECT COUNT(*) as count FROM members ${where}`).get(...params).count;

  return { members, total, limit, offset };
};

const updateLineMyShopCustomerId = (memberId, customerId) => {
  const db = getDb();
  db.prepare('UPDATE members SET line_my_shop_customer_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(customerId, memberId);
};

module.exports = {
  createMember,
  verifyMember,
  getMemberById,
  getMemberByEmail,
  updateMember,
  getAllMembers,
  updateLineMyShopCustomerId,
};
