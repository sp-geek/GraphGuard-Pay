const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { clientOrigin } = require('./config/env');

const app = express();
app.use(helmet());
app.use(cors({ origin: clientOrigin }));
// Later: mount the Razorpay webhook ABOVE express.json(), it needs the raw body
app.use(express.json({ limit: '10kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/v1/auth', require('./routes/auth.routes'));
app.use(require('./middleware/errors'));

module.exports = app;
