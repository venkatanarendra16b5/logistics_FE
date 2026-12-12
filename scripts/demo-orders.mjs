#!/usr/bin/env node
/**
 * Dev helper: fills a LOCAL logistics_BE (PAYMENT_PROVIDER=mock) with demo orders so the console has data.
 * Registers customers around Darsi (a village cluster ~8 km out plus city orders), fills carts, places UPI orders
 * and captures them through the mock gateway's signed webhook.
 *
 *   node scripts/demo-orders.mjs [apiBase=http://localhost:3000/api/v1] [villageOrders=4] [cityOrders=2]
 *
 * Never point this at a real environment.
 */
import { createHmac, randomUUID } from 'node:crypto';

const BASE = process.argv[2] ?? 'http://localhost:3000/api/v1';
const VILLAGE = Number(process.argv[3] ?? 4);
const CITY = Number(process.argv[4] ?? 2);
const MOCK_SECRET = 'mock-gateway-secret'; // matches logistics_BE src/integrations/payments/mock-gateway.ts

async function call(method, path, { token, body, headers = {} } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data)}`);
  return data;
}

const products = await call('GET', '/catalog/products');
const bySku = Object.fromEntries(products.map((p) => [p.sku, p.id]));
const run = Date.now().toString().slice(-6);

async function placeOrder(i, point, locality, cart) {
  const phone = `97${run}${String(i).padStart(2, '0')}`;
  const fullName = `Demo Customer ${i}`;
  await call('POST', '/customers/register', { body: { fullName, phone, password: 'Secret@123' } });
  const { token } = await call('POST', '/auth/login', { body: { phone, password: 'Secret@123' } });
  const addr = await call('POST', '/customers/me/addresses', {
    token,
    body: { line1: `${10 + i} Main road`, locality, city: 'Darsi', pincode: '523247', latitude: point.lat, longitude: point.lng },
  });
  for (const [sku, quantity] of Object.entries(cart)) await call('PUT', `/cart/items/${bySku[sku]}`, { token, body: { quantity } });
  const placed = await call('POST', '/orders', { token, body: { addressId: Number(addr.id), paymentMethod: 'UPI' }, headers: { 'Idempotency-Key': randomUUID() } });
  const { order, payment } = placed;
  const hook = JSON.stringify({ eventId: `evt-${randomUUID()}`, type: 'payment.captured', providerOrderId: payment.checkout.providerOrderId, providerPaymentId: `pay_${randomUUID()}`, amount: order.grand_total });
  await call('POST', '/payments/webhooks/mock', { body: hook, headers: { 'x-mock-signature': createHmac('sha256', MOCK_SECRET).update(hook).digest('hex') } });
  console.log(`${order.order_number}  ${order.zone_type.padEnd(7)} ${locality.padEnd(12)} ₹${(order.grand_total / 100).toFixed(2)}`);
}

let n = 0;
// Village cluster ~8 km north-east of Darsi, points within ~1 km of each other.
for (let k = 0; k < VILLAGE; k++) {
  await placeOrder(++n, { lat: 15.832 + k * 0.002, lng: 79.712 + (k % 2) * 0.003 }, 'Kurichedu Rd', { 'RICE-SONA-25': 3, 'GNUT-OIL-5': 1 });
}
// City orders inside Darsi's city zone.
for (let k = 0; k < CITY; k++) {
  await placeOrder(++n, { lat: 15.765 + k * 0.004, lng: 79.676 + k * 0.003 }, 'Darsi town', { 'ATTA-10': 1, 'TOOR-1': 2, 'GNUT-OIL-5': 1 });
}
console.log(`Placed ${n} paid orders.`);
