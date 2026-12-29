const { z } = require('zod');
const { fraudUrl, serviceKey } = require('../config/env');

const responseSchema = z.object({
  transaction_id: z.string(),
  fraud_probability: z.number().min(0).max(1),
  model: z.string(),
  model_version: z.string(),
});

// Returns null on any failure, so the caller holds the payment
exports.predict = async (tx) => {
  try {
    const res = await fetch(`${fraudUrl}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Service-Key': serviceKey },
      body: JSON.stringify({
        transaction_id: tx.id,
        sender_id: tx.senderId,
        receiver_id: tx.receiverId,
        amount: tx.amountPaise / 100,
        transaction_type: tx.type,
        timestamp: tx.createdAt.toISOString(),
      }),
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = responseSchema.parse(await res.json());
    if (data.transaction_id !== tx.id) throw new Error('transaction_id mismatch');
    return data;
  } catch (err) {
    console.error('Fraud service failed:', err.message);
    return null;
  }
};
