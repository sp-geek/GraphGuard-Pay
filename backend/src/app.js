const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { clientOrigin } = require('./config/env');

const app = express();
app.use(helmet());
app.use(cors({ origin: clientOrigin }));
// The webhook must come before express.json(), its signature needs the raw body
app.post(
  '/api/v1/webhooks/razorpay',
  express.raw({ type: 'application/json' }),
  require('./controllers/payment.controller').webhook
);
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/v1/auth', require('./routes/auth.routes'));
app.use('/api/v1/transactions', require('./routes/transaction.routes'));
app.use('/api/v1/admin', require('./routes/admin.routes'));
app.use('/api/v1', require('./routes/payment.routes'));
app.use(require('./middleware/errors'));

module.exports = app;
