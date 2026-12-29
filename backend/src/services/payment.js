const { createHmac, timingSafeEqual } = require('crypto');

exports.validSignature = (data, signature, secret) => {
  const expected = Buffer.from(createHmac('sha256', secret).update(data).digest('hex'));
  const given = Buffer.from(String(signature || ''));
  return expected.length === given.length && timingSafeEqual(expected, given);
};
