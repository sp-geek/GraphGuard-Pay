const { z } = require('zod');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const fraudClient = require('../services/fraudClient');
const riskPolicy = require('../services/riskPolicy');

const createSchema = z.object({
  receiverId: z.string().trim().min(1).max(40),
  amountPaise: z.number().int().min(100).max(10_000_000),
});
const keySchema = z.string().min(8).max(100);
const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// Customers never see the fraud score, which would help someone probe the model
const view = (tx, role) => ({
  id: tx.id,
  senderId: tx.senderId,
  receiverId: tx.receiverId,
  amountPaise: tx.amountPaise,
  riskDecision: tx.riskDecision,
  reviewStatus: tx.reviewStatus,
  paymentStatus: tx.paymentStatus,
  createdAt: tx.createdAt,
  ...(role === 'admin' && {
    fraudProbability: tx.fraudProbability,
    mlStatus: tx.mlStatus,
    modelVersion: tx.modelVersion,
  }),
});

exports.create = async (req, res) => {
  const { receiverId, amountPaise } = createSchema.parse(req.body);
  const key = keySchema.safeParse(req.get('Idempotency-Key'));
  if (!key.success) {
    return res.status(400).json({ message: 'Idempotency-Key header (8 to 100 characters) is required' });
  }

  const sender = await User.findById(req.user.id);
  if (!sender) return res.status(401).json({ message: 'User not found' });
  if (sender.accountId === receiverId) {
    return res.status(400).json({ message: 'You cannot pay yourself' });
  }
  if (!(await User.exists({ accountId: receiverId, role: 'customer' }))) {
    return res.status(404).json({ message: 'Receiver not found' });
  }

  let tx;
  try {
    tx = await Transaction.create({
      senderId: sender.accountId,
      receiverId,
      amountPaise,
      idempotencyKey: key.data,
    });
  } catch (err) {
    if (err.code !== 11000) throw err;
    const old = await Transaction.findOne({ senderId: sender.accountId, idempotencyKey: key.data });
    if (old.receiverId !== receiverId || old.amountPaise !== amountPaise) {
      return res.status(409).json({ message: 'Idempotency-Key already used for a different payment' });
    }
    return res.status(200).json({ transaction: view(old, req.user.role) });
  }

  tx.set(riskPolicy.decide(await fraudClient.predict(tx)));
  await tx.save();
  res.status(201).json({ transaction: view(tx, req.user.role) });
};

exports.list = async (req, res) => {
  const { page, limit } = pageSchema.parse(req.query);
  let filter = {};
  if (req.user.role !== 'admin') {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ message: 'User not found' });
    filter = { senderId: user.accountId };
  }
  const [items, total] = await Promise.all([
    Transaction.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Transaction.countDocuments(filter),
  ]);
  res.json({ page, limit, total, transactions: items.map((t) => view(t, req.user.role)) });
};
