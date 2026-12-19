export default async function ({ load, assert }) {
  const sentTo = [];
  const { sendCampaign } = await load({
    modules: {
      './sms-gateway.js': { sendSms: async (phone) => { sentTo.push(phone); return 2; } },
    },
  });
  const contacts = (count) =>
    Array.from({ length: count }, (_, i) => ({ phone: `+4930${i}`, smsOptIn: true }));

  const small = [...contacts(3), { phone: '+4999', smsOptIn: false }];
  assert.deepEqual(await sendCampaign('Sale ends today', small), { sent: 3, parts: 6 });
  assert.equal(sentTo.length, 3);
  assert.deepEqual(await sendCampaign('Sale ends today', contacts(120)), { sent: 120, parts: 240 });
}
