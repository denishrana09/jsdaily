import { sendSms } from './sms-gateway.js';

const BATCH_SIZE = 50;

export async function sendCampaign(text, contacts) {
  const recipients = contacts.filter((contact) => contact.smsOptIn);
  let parts = 0;

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const batch = recipients.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async (contact) => {
        const billed = await sendSms(contact.phone, text);
        parts += billed;
      })
    );
  }

  return { sent: recipients.length, parts };
}
