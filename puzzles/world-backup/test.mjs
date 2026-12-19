import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';

export default async function ({ load, assert }) {
  const stored = new Map();
  let exitCode = 0;
  const { backUpWorld } = await load({
    modules: {
      'node:child_process': {
        spawn: () => {
          const tar = Object.assign(new EventEmitter(), { stdout: new PassThrough() });
          tar.stdout.on('close', () => tar.emit('close', exitCode, null));
          tar.stdout.end('12345');
          return tar;
        },
      },
      './storage.js': {
        uploadStream: async (key, stream) => {
          let size = 0;
          for await (const chunk of stream) size += chunk.length;
          await new Promise((resolve) => setTimeout(resolve, 10)); // the server confirms
          stored.set(key, size);
          return size;
        },
        deleteFile: async (key) => { stored.delete(key); },
      },
    },
  });
  const result = async (key) => {
    let timer;
    const late = new Promise((resolve) => { timer = setTimeout(resolve, 200, 'still waiting'); });
    const backup = backUpWorld('/srv/world', key).catch((error) => error.message);
    const first = await Promise.race([backup, late]);
    clearTimeout(timer);
    return first;
  };

  assert.equal(await result('a.tar.gz'), 5);
  assert.equal(stored.get('a.tar.gz'), 5);

  exitCode = 2;
  assert.equal(await result('b.tar.gz'), 'tar stopped with code 2');
  assert.equal(stored.has('b.tar.gz'), false);
}
