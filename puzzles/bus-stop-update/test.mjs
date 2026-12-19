import { createHash } from 'node:crypto';

export default async function ({ load, assert }) {
  const good = Buffer.from('version 42');
  const file = { name: 'screen.bin', sha256: createHash('sha256').update(good).digest('hex') };
  const aborted = [];
  // Each mirror answers after some milliseconds, and stops early when told to.
  const answers = {
    'https://down': [1, 503, ''],
    'https://old': [2, 200, 'version 41'],
    'https://good': [20, 200, good],
    'https://slow': [5000, 200, good],
  };
  const { downloadUpdate } = await load({
    globals: {
      fetch: (url, { signal }) => new Promise((resolve, reject) => {
        const mirror = url.slice(0, url.lastIndexOf('/'));
        const [delay, status, body] = answers[mirror];
        const timer = setTimeout(() => resolve(new Response(body, { status })), delay);
        signal.addEventListener('abort', () => {
          clearTimeout(timer);
          aborted.push(mirror);
          reject(signal.reason);
        });
      }),
    },
  });
  const result = (mirrors) =>
    downloadUpdate(file, mirrors).then((bytes) => bytes.toString(), () => 'failed');

  assert.equal(await result(['https://good', 'https://slow']), 'version 42');
  assert.ok(aborted.includes('https://slow'));
  assert.equal(await result(['https://down', 'https://old']), 'failed');
  assert.equal(await result(['https://down', 'https://good', 'https://old']), 'version 42');
}
