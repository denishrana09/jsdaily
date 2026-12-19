import { parse } from 'csv-parse/sync';

export function findPriceChanges(csv, catalogue) {
  const rows = parse(csv, { columns: true, skip_empty_lines: true });
  const changes = [];

  for (const row of rows) {
    const product = catalogue.get(row.sku);
    if (!product) continue;

    const price = Number(row.price.replace(/[$,]/g, ''));
    if (price === product.price) continue;

    changes.push({
      sku: row.sku,
      price,
      reduced: price < product.price,
      inStock: parseInt(row.stock, 10) > 0,
    });
  }
  return changes;
}
