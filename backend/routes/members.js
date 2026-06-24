const router = require('express').Router();
const ctrl = require('../controllers/memberController');
const { authenticate, requireAdmin, requireOwnerOrAdmin } = require('../middleware/auth');
const { memberRegistrationRules, memberUpdateRules } = require('../utils/validators');

router.post('/register', memberRegistrationRules(), ctrl.register);
router.post('/verify', ctrl.verifyEmail);
router.post('/login', ctrl.login);
router.get('/', authenticate, requireAdmin, ctrl.getAllMembers);
router.get('/:id', authenticate, requireOwnerOrAdmin('id'), ctrl.getProfile);
router.put('/:id', authenticate, requireOwnerOrAdmin('id'), memberUpdateRules(), ctrl.updateProfile);

module.exports = router;
