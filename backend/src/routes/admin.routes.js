const router = require('express').Router();
const c = require('../controllers/admin.controller');
const { auth, requireRole } = require('../middleware/auth');
const { serviceKey } = require('../config/env');

// The ML service uploads results with the service key, not a login
router.post(
  '/experiments',
  (req, res, next) =>
    req.get('X-Service-Key') === serviceKey ? next() : res.status(401).json({ message: 'Bad service key' }),
  c.saveExperiment
);

router.use(auth, requireRole('admin'));
router.get('/alerts', c.alerts);
router.patch('/alerts/:id', c.review);
router.get('/stats', c.stats);
router.get('/graph/:accountId', c.graph);
router.get('/experiments', c.listExperiments);

module.exports = router;
