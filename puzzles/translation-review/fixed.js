import { saveVerdict } from './translations-api.js';

export function setUpReviewQueue(list, status) {
  list.addEventListener('click', async (event) => {
    const { verdict } = event.target.closest('button')?.dataset ?? {};
    if (!verdict) return;

    const row = event.target.closest('li');
    row.inert = true;

    try {
      await saveVerdict(row.dataset.id, verdict);
      row.remove();
      status.textContent = `${list.children.length} left to review`;
    } catch {
      row.inert = false;
      status.textContent = 'Not saved. Please try again.';
    }
  });
}
