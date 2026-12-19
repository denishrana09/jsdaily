import { createHmac, timingSafeEqual } from 'node:crypto';
import { orders } from './orders.js';

function isSigned(body, signature, secret) {
  const expected = createHmac('sha256', secret).update(body).digest();
  const sent = Buffer.from(signature ?? '', 'hex');
  return sent.length === expected.length && timingSafeEqual(sent, expected);
}

export async function handleReturn(request, secret) {
  const body = await request.text();
  if (!isSigned(body, request.headers.get('x-signature'), secret)) {
    return new Response('Bad signature', { status: 401 });
  }

  const { orderId, reason } = JSON.parse(body, (key, value, context) =>
    key === 'orderId' ? context.source : value
  );
  const order = await orders.findOne({ marketplaceId: String(orderId) });
  if (!order) return new Response('Unknown order', { status: 404 });

  await orders.update(order.id, { status: 'returned', reason });
  return new Response(null, { status: 204 });
}
