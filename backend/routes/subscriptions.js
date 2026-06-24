const router = require('express').Router();
const ctrl = require('../controllers/subscriptionController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { validateWebhookSignature } = require('../middleware/webhookValidator');
const { subscriptionCreateRules } = require('../utils/validators');

router.post('/create', authenticate, subscriptionCreateRules(), ctrl.createSubscription);
router.post('/webhook', validateWebhookSignature, ctrl.handleWebhook);
router.get('/active', authenticate, requireAdmin, ctrl.getActiveSubscriptions);
router.get('/member/:memberId', authenticate, ctrl.getMemberSubscriptions);

module.exports = router;
