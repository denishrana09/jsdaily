import { Readable } from 'node:stream';

export default async function ({ load, assert }) {
  const { importPlaces } = await load();
  const names = ['Łódź', 'Kraków', 'Gdańsk'];
  const file = Buffer.from(names.map((name) => JSON.stringify({ name })).join('\n'));

  // Whatever the chunk size, the result must be the same.
  for (const size of [file.length, 13, 12, 5, 1]) {
    const chunks = [];
    for (let i = 0; i < file.length; i += size) chunks.push(file.subarray(i, i + size));
    const saved = [];
    const places = { upsert: async (place) => { saved.push(place.name); } };
    const count = await importPlaces(Readable.from(chunks, { objectMode: false }), places);
    assert.equal(count, 3);
    assert.deepEqual(saved, names, `chunks of ${size} bytes`);
  }
}
