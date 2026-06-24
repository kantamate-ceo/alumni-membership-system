const router = require('express').Router();
const ctrl = require('../controllers/analyticsController');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.get('/revenue', authenticate, requireAdmin, ctrl.getRevenue);
router.get('/inventory', authenticate, requireAdmin, ctrl.getInventory);
router.get('/members', authenticate, requireAdmin, ctrl.getMembers);

module.exports = router;
