const { Schema, model } = require('mongoose');

module.exports = model(
  'Review',
  new Schema(
    {
      transactionId: { type: Schema.Types.ObjectId, ref: 'Transaction', required: true, index: true },
      adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      action: { type: String, enum: ['APPROVED', 'REJECTED'], required: true },
      note: String,
    },
    { timestamps: true }
  )
);
