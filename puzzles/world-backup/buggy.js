import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { uploadStream, deleteFile } from './storage.js';

export async function backUpWorld(worldDir, key) {
  const tar = spawn('tar', ['-czf', '-', '.'], {
    cwd: worldDir,
    stdio: ['ignore', 'pipe', 'inherit'],
  });

  const size = await uploadStream(key, tar.stdout);

  const [code] = await once(tar, 'close');
  if (code !== 0) {
    await deleteFile(key);
    throw new Error(`tar stopped with code ${code}`);
  }
  return size;
}
