const { fraudThreshold } = require('../config/env');

exports.decide = (prediction) => {
  const hold = !prediction || prediction.fraud_probability >= fraudThreshold;
  return {
    fraudProbability: prediction?.fraud_probability,
    modelVersion: prediction?.model_version,
    mlStatus: prediction ? 'ok' : 'unavailable',
    riskDecision: hold ? 'HOLD' : 'ALLOW',
    reviewStatus: hold ? 'OPEN' : 'NONE',
  };
};
