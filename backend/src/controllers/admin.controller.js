const { z } = require('zod');
const { isValidObjectId } = require('mongoose');
const Transaction = require('../models/Transaction');
const Review = require('../models/Review');
const Experiment = require('../models/Experiment');

const reviewSchema = z.object({
  action: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(500).optional(),
});
const experimentSchema = z.object({
  model: z.string().min(1).max(60),
  version: z.string().min(1).max(30),
  metrics: z.record(z.string(), z.number()),
  lossHistory: z.array(z.object({ epoch: z.number(), train: z.number(), validation: z.number() })).optional(),
  confusionMatrix: z.array(z.array(z.number().int().min(0))).optional(),
  deployed: z.boolean().optional(),
});

exports.alerts = async (req, res) => {
  const alerts = await Transaction.find({ reviewStatus: 'OPEN' }).sort({ createdAt: -1 }).limit(100);
  res.json({ count: alerts.length, alerts });
};

exports.review = async (req, res) => {
  const { action, note } = reviewSchema.parse(req.body);
  if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Alert not found' });
  // Matching on OPEN means two admins cannot both decide the same alert
  const tx = await Transaction.findOneAndUpdate(
    { _id: req.params.id, reviewStatus: 'OPEN' },
    { reviewStatus: action },
    { returnDocument: 'after' }
  );
  if (!tx) return res.status(409).json({ message: 'No open alert with that id' });
  await Review.create({ transactionId: tx._id, adminId: req.user.id, action, note });
  res.json({ transaction: tx });
};

exports.stats = async (req, res) => {
  const [total, held, openAlerts, rejected, paid, mlFailures] = await Promise.all(
    [
      {},
      { riskDecision: 'HOLD' },
      { reviewStatus: 'OPEN' },
      { reviewStatus: 'REJECTED' },
      { paymentStatus: 'PAID' },
      { mlStatus: 'unavailable' },
    ].map((filter) => Transaction.countDocuments(filter))
  );
  res.json({ total, held, openAlerts, rejected, paid, mlFailures });
};

exports.graph = async (req, res) => {
  const id = req.params.accountId;
  const txs = await Transaction.find({ $or: [{ senderId: id }, { receiverId: id }] })
    .sort({ createdAt: -1 })
    .limit(200);
  const accounts = new Set([id]);
  const edges = txs.map((t) => {
    accounts.add(t.senderId).add(t.receiverId);
    return {
      id: t.id,
      source: t.senderId,
      target: t.receiverId,
      amountPaise: t.amountPaise,
      riskDecision: t.riskDecision,
    };
  });
  res.json({ nodes: [...accounts].map((a) => ({ id: a })), edges });
};

exports.listExperiments = async (req, res) => {
  res.json({ experiments: await Experiment.find().sort({ createdAt: -1 }) });
};

// Sending the same model and version again updates it
exports.saveExperiment = async (req, res) => {
  const data = experimentSchema.parse(req.body);
  const experiment = await Experiment.findOneAndUpdate(
    { model: data.model, version: data.version },
    data,
    { upsert: true, returnDocument: 'after' }
  );
  if (data.deployed) {
    await Experiment.updateMany({ _id: { $ne: experiment._id } }, { deployed: false });
  }
  res.status(201).json({ experiment });
};
