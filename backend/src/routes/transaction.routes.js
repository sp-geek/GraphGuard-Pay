const router = require('express').Router();
const c = require('../controllers/transaction.controller');
const { auth, requireRole } = require('../middleware/auth');

router.post('/', auth, requireRole('customer'), c.create);
router.get('/', auth, c.list);

module.exports = router;
