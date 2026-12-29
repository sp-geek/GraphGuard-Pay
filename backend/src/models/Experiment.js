const { Schema, model } = require('mongoose');

const experimentSchema = new Schema(
  {
    model: { type: String, required: true },
    version: { type: String, required: true },
    metrics: { type: Schema.Types.Mixed, required: true },
    lossHistory: [Schema.Types.Mixed],
    confusionMatrix: [[Number]],
    deployed: { type: Boolean, default: false },
  },
  // "model" is also a Mongoose method name, so silence that warning
  { timestamps: true, suppressReservedKeysWarning: true }
);
experimentSchema.index({ model: 1, version: 1 }, { unique: true });

module.exports = model('Experiment', experimentSchema);
