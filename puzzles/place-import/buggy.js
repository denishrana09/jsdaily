export async function importPlaces(upload, places) {
  let rest = '';
  let saved = 0;

  async function savePlace(line) {
    if (line.trim() === '') return;
    await places.upsert(JSON.parse(line));
    saved += 1;
  }

  for await (const chunk of upload) {
    rest += chunk.toString('utf8');
    const lines = rest.split('\n');
    rest = lines.pop();
    for (const line of lines) await savePlace(line);
  }

  await savePlace(rest);
  return saved;
}
