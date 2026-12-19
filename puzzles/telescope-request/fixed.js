import { queue } from './telescope-queue.js';

const MAX_MINUTES = 120;
const PRESETS = {
  galaxy: { exposure: 300, frames: 12, filter: 'clear' },
  nebula: { exposure: 600, frames: 8, filter: 'h-alpha' },
};

export async function requestImages(target, options = {}) {
  const { notBefore, note = '', ...camera } = options;
  const filledIn = Object.fromEntries(
    Object.entries(camera).filter(([, value]) => value !== undefined)
  );
  const settings = { ...PRESETS[target.kind], ...filledIn };

  const minutes = (settings.exposure * settings.frames) / 60;
  if (minutes > MAX_MINUTES) throw new RangeError('More than 2 hours');

  return queue.add({
    ...settings,
    target: target.name,
    notBefore: notBefore ?? new Date(),
    note: note.trim(),
  });
}
