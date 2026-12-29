const { Schema, model } = require('mongoose');

module.exports = model(
  'WebhookEvent',
  new Schema({ eventId: { type: String, required: true, unique: true }, event: String }, { timestamps: true })
);
