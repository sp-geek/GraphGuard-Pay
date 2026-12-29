// Stand-in for the GNN service: amounts of Rs 10,000 or more look risky
require('dotenv').config({ quiet: true });
const express = require('express');

const app = express();
app.use(express.json());
app.post('/predict', (req, res) => {
  if (req.get('X-Service-Key') !== (process.env.SERVICE_KEY || 'dev-service-key')) {
    return res.status(401).json({ message: 'Bad service key' });
  }
  res.json({
    transaction_id: req.body.transaction_id,
    fraud_probability: req.body.amount >= 10000 ? 0.9 : 0.1,
    model: 'mock',
    model_version: '0',
  });
});
app.listen(8000, () => console.log('Mock fraud service on port 8000'));
