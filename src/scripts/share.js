export const SITE = 'https://jsdaily.org';

/** Opens the share sheet on a phone, copies on a computer. `out` says what happened.
 *  True if it was shared or copied. */
export async function share(text, out) {
  // The share sheet is for phones. On a computer, pasting is quicker.
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); return true; } catch (error) {
      if (error.name === 'AbortError') return false;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    out.textContent = `Copied. Paste it anywhere:\n${text}`;
    return true;
  } catch {
    out.textContent = `Copy this:\n${text}`;
    return false;
  }
}
