const { body, param, query } = require('express-validator');

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+66[0-9]{9}$/;

const validateEmail = (email) => emailRegex.test(email);
const validatePhone = (phone) => phoneRegex.test(phone);
const validateGraduationYear = (year) => {
  const y = parseInt(year);
  return y >= 1960 && y <= new Date().getFullYear() + 1;
};

const memberRegistrationRules = () => [
  body('email')
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage('Valid email address required'),
  body('fullName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('phone')
    .trim()
    .matches(/^\+66[0-9]{9}$/)
    .withMessage('Phone must be in format +66XXXXXXXXX (10 digits after +66)'),
  body('graduationYear')
    .isInt({ min: 1960, max: new Date().getFullYear() + 1 })
    .withMessage(`Graduation year must be between 1960 and ${new Date().getFullYear() + 1}`),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('Password must contain at least one letter and one number'),
];

const memberUpdateRules = () => [
  body('phone')
    .optional()
    .trim()
    .matches(/^\+66[0-9]{9}$/)
    .withMessage('Phone must be in format +66XXXXXXXXX'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Address too long'),
  body('profilePhoto')
    .optional()
    .trim()
    .isURL()
    .withMessage('Profile photo must be a valid URL'),
];

const subscriptionCreateRules = () => [
  body('memberId')
    .trim()
    .notEmpty()
    .withMessage('Member ID required'),
  body('planType')
    .trim()
    .isIn(['annual', 'lifetime'])
    .withMessage('Plan type must be annual or lifetime'),
];

const orderCreateRules = () => [
  body('items')
    .isArray({ min: 1 })
    .withMessage('At least one item required'),
  body('items.*.productId')
    .notEmpty()
    .withMessage('Product ID required for each item'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
];

module.exports = {
  validateEmail,
  validatePhone,
  validateGraduationYear,
  memberRegistrationRules,
  memberUpdateRules,
  subscriptionCreateRules,
  orderCreateRules,
};
