export function createTranscriber() {
  const controller = new AbortController();

  async function start(recording) {
    try {
      const response = await fetch('/api/transcripts', {
        method: 'POST',
        body: recording,
        signal: controller.signal,
      });
      if (!response.ok) return { status: 'failed' };

      const { text } = await response.json();
      return { status: 'done', text };
    } catch (error) {
      if (error.name === 'AbortError') return { status: 'cancelled' };
      return { status: 'failed' };
    }
  }

  return { start, cancel: () => controller.abort() };
}
