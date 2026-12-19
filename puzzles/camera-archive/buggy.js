export async function archiveDay(camera, storage, day) {
  const startedAt = Date.now();
  const report = { day, clips: 0, bytes: 0 };
  const session = await camera.connect();

  try {
    for (const clip of await session.listClips(day)) {
      const video = await session.download(clip.name);
      await storage.put(`${camera.id}/${day}/${clip.name}`, video);
      report.clips += 1;
      report.bytes += video.length;
    }
    await session.deleteClips(day);
  } finally {
    await session.close();
    report.seconds = Math.round((Date.now() - startedAt) / 1000);
    return report;
  }
}
