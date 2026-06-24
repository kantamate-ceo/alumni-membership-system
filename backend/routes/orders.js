const router = require('express').Router();
const ctrl = require('../controllers/orderController');
const { authenticate, requireOwnerOrAdmin } = require('../middleware/auth');
const { validateWebhookSignature } = require('../middleware/webhookValidator');
const { orderCreateRules } = require('../utils/validators');

router.post('/create', authenticate, orderCreateRules(), ctrl.createOrder);
router.post('/webhook', validateWebhookSignature, ctrl.handleWebhook);
router.get('/member/:memberId', authenticate, requireOwnerOrAdmin('memberId'), ctrl.getMemberOrders);
router.get('/:orderId', authenticate, ctrl.getOrder);
router.put('/:orderId', authenticate, ctrl.updateOrder);

module.exports = router;
