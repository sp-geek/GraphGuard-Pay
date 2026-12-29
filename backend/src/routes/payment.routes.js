const router = require('express').Router();
const c = require('../controllers/payment.controller');
const { auth, requireRole } = require('../middleware/auth');

router.post('/transactions/:id/pay', auth, requireRole('customer'), c.createOrder);
router.post('/payments/verify', auth, requireRole('customer'), c.verify);

module.exports = router;
