import { createHmac } from 'node:crypto';

export default async function ({ load, assert }) {
  const secret = 'test-secret';
  const table = [
    { id: 1, marketplaceId: '1190482536715264003' },
    { id: 2, marketplaceId: '4021' },
  ];
  const updates = [];
  const { handleReturn } = await load({
    modules: {
      './orders.js': {
        orders: {
          findOne: async ({ marketplaceId }) =>
            table.find((order) => order.marketplaceId === marketplaceId) ?? null,
          update: async (id, change) => { updates.push({ id, ...change }); },
        },
      },
    },
  });
  const sign = (body) => createHmac('sha256', secret).update(body).digest('hex');
  const post = async (body, signature = sign(body)) => {
    const headers = signature ? { 'x-signature': signature } : {};
    const request = new Request('https://shop.example/returns', { method: 'POST', body, headers });
    return (await handleReturn(request, secret)).status;
  };

  const small = '{"orderId":4021,"reason":"zu groß"}';
  assert.equal(await post(small), 204);
  assert.equal(await post(small, 'abc'), 401);
  assert.equal(await post(small, sign('other')), 401);
  assert.equal(await post(small, null), 401);
  assert.equal(await post('{"orderId":77,"reason":"late"}'), 404);
  assert.deepEqual(updates, [{ id: 2, status: 'returned', reason: 'zu groß' }]);

  assert.equal(await post('{"orderId":1190482536715264003,"reason":"too small"}'), 204);
  assert.deepEqual(updates.at(-1), { id: 1, status: 'returned', reason: 'too small' });
}
