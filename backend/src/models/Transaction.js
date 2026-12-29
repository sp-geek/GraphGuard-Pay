const { Schema, model } = require('mongoose');

const transactionSchema = new Schema(
  {
    senderId: { type: String, required: true },
    receiverId: { type: String, required: true },
    amountPaise: { type: Number, required: true, min: 100 },
    type: { type: String, default: 'TRANSFER' },
    idempotencyKey: { type: String, required: true },
    fraudProbability: Number,
    mlStatus: { type: String, enum: ['ok', 'unavailable'] },
    modelVersion: String,
    riskDecision: { type: String, enum: ['PENDING', 'ALLOW', 'HOLD'], default: 'PENDING' },
    reviewStatus: { type: String, enum: ['NONE', 'OPEN', 'APPROVED', 'REJECTED'], default: 'NONE' },
    paymentStatus: {
      type: String,
      enum: ['NOT_STARTED', 'ORDER_CREATED', 'PAID', 'FAILED'],
      default: 'NOT_STARTED',
    },
    razorpayOrderId: String,
    razorpayPaymentId: String,
  },
  { timestamps: true }
);

transactionSchema.index({ senderId: 1, idempotencyKey: 1 }, { unique: true });
transactionSchema.index({ senderId: 1, createdAt: -1 });
transactionSchema.index({ receiverId: 1, createdAt: -1 });
transactionSchema.index({ razorpayOrderId: 1 }, { unique: true, sparse: true });

module.exports = model('Transaction', transactionSchema);
