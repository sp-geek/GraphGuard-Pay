require('dotenv').config({ quiet: true });

for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) throw new Error(`Missing ${key} in .env`);
}

const fraudThreshold = Number(process.env.FRAUD_THRESHOLD || 0.5);
if (!(fraudThreshold >= 0 && fraudThreshold <= 1)) throw new Error('FRAUD_THRESHOLD must be 0 to 1');

module.exports = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  fraudUrl: process.env.FRAUD_URL || 'http://localhost:8000',
  serviceKey: process.env.SERVICE_KEY || 'dev-service-key',
  fraudThreshold,
};
