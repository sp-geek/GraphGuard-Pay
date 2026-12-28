const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const c = require('../controllers/auth.controller');
const { auth } = require('../middleware/auth');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

router.post('/register', limiter, c.register);
router.post('/login', limiter, c.login);
router.get('/me', auth, c.me);

module.exports = router;
