import { getSizeMb } from './storage-api.js';

export async function storageUsage(workspace) {
  const { folders, limitMb } = workspace;
  const active = folders.filter((folder) => !folder.archivedAt);

  const usedMb = await active.reduce(
    async (sum, { id }) => (await sum) + (await getSizeMb(id)),
    0
  );

  return {
    usedMb: Math.round(usedMb),
    percent: Math.round((usedMb / limitMb) * 100),
    overLimit: usedMb > limitMb,
  };
}
