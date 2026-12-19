export default async function ({ load, assert }) {
  const later = (value) => new Promise((resolve) => setTimeout(resolve, 2, value));
  const { exportInvoices } = await load({
    modules: { './pdf.js': { renderPdf: (invoice) => later(`pdf ${invoice.id}`) } },
  });
  const files = {};
  const db = { invoices: { findByMonth: async () => [{ id: 'a1' }, { id: 'a2' }] } };
  const storage = { upload: async (path, body) => { files[path] = body; return later(`https://cdn/${path}`); } };

  const count = await exportInvoices(db, storage, '2026-03');
  assert.equal(count, 2);
  assert.deepEqual(JSON.parse(files['2026-03/manifest.json']).map((e) => e.id).sort(), ['a1', 'a2']);
}
