import { renderPdf } from './pdf.js';

export async function exportInvoices(db, storage, month) {
  const invoices = await db.invoices.findByMonth(month);
  const manifest = [];

  for (const invoice of invoices) {
    const pdf = await renderPdf(invoice);
    const url = await storage.upload(`${month}/${invoice.id}.pdf`, pdf);
    manifest.push({ id: invoice.id, url });
  }

  await storage.upload(`${month}/manifest.json`, JSON.stringify(manifest));
  return manifest.length;
}
