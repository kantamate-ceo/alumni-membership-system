const { verifyToken } = require('../config/jwt');
const { getDb } = require('../config/database');
const { ERROR_CODES, ROLES } = require('../utils/constants');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Access token required',
      code: ERROR_CODES.UNAUTHORIZED,
    });
  }

  const token = authHeader.substring(7);
  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? ERROR_CODES.TOKEN_EXPIRED : ERROR_CODES.INVALID_TOKEN;
    return res.status(401).json({
      success: false,
      error: err.name === 'TokenExpiredError' ? 'Token has expired' : 'Invalid token',
      code,
    });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== ROLES.ADMIN) {
    return res.status(403).json({
      success: false,
      error: 'Admin access required',
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  next();
};

const requireOwnerOrAdmin = (paramName = 'id') => (req, res, next) => {
  const resourceMemberId = req.params[paramName];
  if (req.user?.role === ROLES.ADMIN || req.user?.userId === resourceMemberId) {
    return next();
  }
  return res.status(403).json({
    success: false,
    error: 'Access denied',
    code: ERROR_CODES.FORBIDDEN,
  });
};

module.exports = { authenticate, requireAdmin, requireOwnerOrAdmin };
