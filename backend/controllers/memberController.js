const { validationResult } = require('express-validator');
const memberService = require('../services/memberService');
const emailService = require('../services/emailService');
const lineMyShopService = require('../services/lineMyShopService');
const { createTokenPair } = require('../config/jwt');
const { getMemberByEmail } = require('../services/memberService');
const { verifyPassword } = require('../utils/hashers');
const { createError } = require('../middleware/errorHandler');
const { ERROR_CODES } = require('../utils/constants');
const logger = require('../utils/logger');

const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, error: 'Validation failed', code: ERROR_CODES.VALIDATION_ERROR, details: errors.array() });
    }

    const { email, fullName, phone, graduationYear, password } = req.body;
    const result = await memberService.createMember({ email, fullName, phone, graduationYear, password });

    const member = await memberService.getMemberById(result.id);
    try {
      await emailService.sendVerificationEmail({ email, full_name: fullName }, result.token);
    } catch (emailErr) {
      logger.error('Failed to send verification email', { error: emailErr.message, email });
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
      memberId: result.id,
      verificationToken: process.env.NODE_ENV !== 'production' ? result.token : undefined,
    });
  } catch (err) {
    next(err);
  }
};

const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, error: 'Verification token required', code: ERROR_CODES.VALIDATION_ERROR });
    }

    const member = await memberService.verifyMember(token);

    try {
      const lmsResult = await lineMyShopService.createCustomer(member);
      if (lmsResult?.customerId) {
        await memberService.updateLineMyShopCustomerId(member.id, lmsResult.customerId);
        member.line_my_shop_customer_id = lmsResult.customerId;
      }
    } catch (lmsErr) {
      logger.error('Failed to create Line My Shop customer', { error: lmsErr.message, memberId: member.id });
    }

    const tokens = createTokenPair(member);

    res.json({
      success: true,
      message: 'Email verified successfully. You are now an active member.',
      member: {
        id: member.id,
        email: member.email,
        fullName: member.full_name,
        status: member.status,
      },
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    const member = await getMemberByEmail(email);
    if (!member) {
      return res.status(401).json({ success: false, error: 'Invalid credentials', code: ERROR_CODES.UNAUTHORIZED });
    }

    const valid = await verifyPassword(password, member.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials', code: ERROR_CODES.UNAUTHORIZED });
    }

    const tokens = createTokenPair(member);
    res.json({
      success: true,
      member: {
        id: member.id,
        email: member.email,
        fullName: member.full_name,
        status: member.status,
        role: member.role,
      },
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const member = memberService.getMemberById(id);
    if (!member) {
      throw createError('Member not found', 404, ERROR_CODES.MEMBER_NOT_FOUND);
    }

    const { getDb } = require('../config/database');
    const db = getDb();
    const subscription = db.prepare(`
      SELECT plan_type, status, expires_at FROM subscriptions
      WHERE member_id = ? AND status = 'active'
      ORDER BY created_at DESC LIMIT 1
    `).get(id);

    const orderCount = db.prepare(`SELECT COUNT(*) as count FROM orders WHERE member_id = ?`).get(id).count;

    res.json({
      success: true,
      member: {
        id: member.id,
        email: member.email,
        fullName: member.full_name,
        phone: member.phone,
        graduationYear: member.graduation_year,
        status: member.status,
        role: member.role,
        profilePhoto: member.profile_photo,
        address: member.address,
        createdAt: member.created_at,
        subscription: subscription || null,
        orderCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, error: 'Validation failed', details: errors.array() });
    }

    const { id } = req.params;
    const existing = memberService.getMemberById(id);
    if (!existing) {
      throw createError('Member not found', 404, ERROR_CODES.MEMBER_NOT_FOUND);
    }

    const updated = memberService.updateMember(id, req.body);
    res.json({ success: true, member: updated });
  } catch (err) {
    next(err);
  }
};

const getAllMembers = async (req, res, next) => {
  try {
    const { status, graduationYear, limit = 50, offset = 0, sortBy, order } = req.query;
    const result = memberService.getAllMembers({ status, graduationYear, limit: parseInt(limit), offset: parseInt(offset), sortBy, order });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, verifyEmail, login, getProfile, updateProfile, getAllMembers };
