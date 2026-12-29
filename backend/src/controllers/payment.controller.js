const { z } = require('zod');
const { isValidObjectId } = require('mongoose');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const WebhookEvent = require('../models/WebhookEvent');
const razorpay = require('../config/razorpay');
const { validSignature } = require('../services/payment');

const verifySchema = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

const notConfigured = (res) => res.status(503).json({ message: 'Razorpay keys are not set' });

exports.createOrder = async (req, res) => {
  if (!razorpay) return notConfigured(res);
  if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Transaction not found' });
  const user = await User.findById(req.user.id);
  let tx = user && (await Transaction.findOne({ _id: req.params.id, senderId: user.accountId }));
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });

  const cleared =
    tx.reviewStatus !== 'REJECTED' && (tx.riskDecision === 'ALLOW' || tx.reviewStatus === 'APPROVED');
  if (!cleared) return res.status(403).json({ message: 'This payment is on hold' });
  if (tx.paymentStatus === 'PAID') return res.status(409).json({ message: 'Already paid' });

  if (!tx.razorpayOrderId) {
    const order = await razorpay.orders.create({
      amount: tx.amountPaise, // from the database, never from the request
      currency: 'INR',
      receipt: tx.id,
    });
    // Only the first request gets to save its order
    await Transaction.updateOne(
      { _id: tx._id, razorpayOrderId: null },
      { razorpayOrderId: order.id, paymentStatus: 'ORDER_CREATED' }
    );
    tx = await Transaction.findById(tx._id);
  }

  res.json({
    keyId: process.env.RAZORPAY_KEY_ID,
    orderId: tx.razorpayOrderId,
    amount: tx.amountPaise,
    currency: 'INR',
  });
};

exports.verify = async (req, res) => {
  if (!razorpay) return notConfigured(res);
  const body = verifySchema.parse(req.body);
  const user = await User.findById(req.user.id);
  const tx =
    user &&
    (await Transaction.findOne({ razorpayOrderId: body.razorpay_order_id, senderId: user.accountId }));
  if (!tx) return res.status(404).json({ message: 'Order not found' });

  const data = `${tx.razorpayOrderId}|${body.razorpay_payment_id}`;
  if (!validSignature(data, body.razorpay_signature, process.env.RAZORPAY_KEY_SECRET)) {
    return res.status(400).json({ message: 'Invalid signature' });
  }

  const payment = await razorpay.payments.fetch(body.razorpay_payment_id);
  if (payment.status !== 'captured') {
    return res.status(202).json({ paymentStatus: tx.paymentStatus, message: 'Waiting for capture' });
  }
  await Transaction.updateOne(
    { _id: tx._id },
    { paymentStatus: 'PAID', razorpayPaymentId: payment.id }
  );
  res.json({ paymentStatus: 'PAID' });
};

exports.webhook = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return res.status(503).json({ message: 'Webhook secret is not set' });
  if (!Buffer.isBuffer(req.body) || !validSignature(req.body, req.get('x-razorpay-signature'), secret)) {
    return res.status(400).json({ message: 'Invalid signature' });
  }
  const eventId = req.get('x-razorpay-event-id');
  if (eventId && (await WebhookEvent.exists({ eventId }))) return res.json({ received: true });

  const { event, payload } = JSON.parse(req.body);
  const payment = payload?.payment?.entity;
  if (payment?.order_id) {
    const filter = { razorpayOrderId: payment.order_id, paymentStatus: { $ne: 'PAID' } };
    if (event === 'payment.captured') {
      await Transaction.updateOne(filter, { paymentStatus: 'PAID', razorpayPaymentId: payment.id });
    } else if (event === 'payment.failed') {
      await Transaction.updateOne(filter, { paymentStatus: 'FAILED' });
    }
  }
  // Recorded after processing, so a failed attempt is retried by Razorpay
  if (eventId) await WebhookEvent.updateOne({ eventId }, { event }, { upsert: true });
  res.json({ received: true });
};
