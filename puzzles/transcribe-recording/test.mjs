// Like the real fetch: rejects at once if the signal is already aborted.
const fakeFetch = (url, { signal }) => new Promise((resolve, reject) => {
  if (signal.aborted) return reject(signal.reason);
  signal.addEventListener('abort', () => reject(signal.reason));
  setImmediate(() => resolve(Response.json({ text: 'Welcome back' })));
});

export default async function ({ load, assert }) {
  const { createTranscriber } = await load({ globals: { fetch: fakeFetch } });
  const { start, cancel } = createTranscriber();
  const recording = new Blob(['audio'], { type: 'audio/webm' });

  assert.deepEqual(await start(recording), { status: 'done', text: 'Welcome back' });
  const first = start(recording);
  cancel();
  assert.deepEqual(await first, { status: 'cancelled' });
  assert.deepEqual(await start(recording), { status: 'done', text: 'Welcome back' });
}
