const { randomBytes } = require('crypto');
const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    accountId: {
      type: String,
      unique: true,
      default: () => 'USER' + randomBytes(6).toString('hex').toUpperCase(),
    },
  },
  { timestamps: true }
);

module.exports = model('User', userSchema);
