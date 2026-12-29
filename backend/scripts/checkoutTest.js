// Throwaway test page on http://localhost:5173 (stop any React dev server first)
const express = require('express');

const page = `<!doctype html><meta charset="utf-8"><title>Checkout test</title>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<p><input id="email" value="test@example.com" placeholder="email"></p>
<p><input id="password" type="password" placeholder="password"></p>
<p><input id="receiver" placeholder="receiver accountId"></p>
<p><input id="rupees" type="number" value="500"> rupees</p>
<button id="pay">Pay</button><pre id="log"></pre>
<script>
const API = 'http://localhost:5000/api/v1';
const log = (x) => (document.getElementById('log').textContent += JSON.stringify(x) + '\\n');
const val = (id) => document.getElementById(id).value.trim();
let token;
async function call(path, body, headers = {}) {
  const res = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...headers },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json();
  log(data);
  if (!res.ok) throw new Error(data.message);
  return data;
}
document.getElementById('pay').onclick = async () => {
  token = undefined;
  token = (await call('/auth/login', { email: val('email'), password: val('password') })).token;
  const { transaction } = await call(
    '/transactions',
    { receiverId: val('receiver'), amountPaise: Math.round(val('rupees') * 100) },
    { 'Idempotency-Key': crypto.randomUUID() }
  );
  const o = await call('/transactions/' + transaction.id + '/pay');
  new Razorpay({
    key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency,
    name: 'GraphGuard Pay',
    handler: (r) => call('/payments/verify', r),
  }).open();
};
</script>`;

express()
  .get('/', (req, res) => res.send(page))
  .listen(5173, () => console.log('Open http://localhost:5173'));
