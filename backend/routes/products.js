const router = require('express').Router();
const ctrl = require('../controllers/productController');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.get('/', ctrl.getProducts);
router.get('/:id', ctrl.getProduct);
router.post('/', authenticate, requireAdmin, ctrl.createProduct);
router.put('/:id', authenticate, requireAdmin, ctrl.updateProduct);

module.exports = router;
