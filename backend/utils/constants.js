const SUBSCRIPTION_PLANS = {
  annual: {
    type: 'annual',
    price: 1500,
    duration: 365,
    autoRenew: true,
    label: 'Annual Membership',
  },
  lifetime: {
    type: 'lifetime',
    price: 5000,
    duration: 36500,
    autoRenew: false,
    label: 'Lifetime Membership',
  },
};

const MEMBER_STATUS = {
  PENDING: 'pending_verification',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  INACTIVE: 'inactive',
};

const SUBSCRIPTION_STATUS = {
  PENDING: 'pending_payment',
  ACTIVE: 'active',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
};

const ORDER_STATUS = {
  PENDING: 'pending_payment',
  PAID: 'paid',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

const ERROR_CODES = {
  DUPLICATE_EMAIL: 'DUPLICATE_EMAIL',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  MEMBER_NOT_FOUND: 'MEMBER_NOT_FOUND',
  MEMBER_NOT_ACTIVE: 'MEMBER_NOT_ACTIVE',
  SUBSCRIPTION_EXISTS: 'SUBSCRIPTION_EXISTS',
  PRODUCT_NOT_FOUND: 'PRODUCT_NOT_FOUND',
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  ORDER_NOT_FOUND: 'ORDER_NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_WEBHOOK: 'INVALID_WEBHOOK',
  EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
};

const ROLES = {
  MEMBER: 'member',
  ADMIN: 'admin',
};

const LOW_STOCK_THRESHOLD = 10;

module.exports = {
  SUBSCRIPTION_PLANS,
  MEMBER_STATUS,
  SUBSCRIPTION_STATUS,
  ORDER_STATUS,
  ERROR_CODES,
  ROLES,
  LOW_STOCK_THRESHOLD,
};
