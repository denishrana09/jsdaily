// Analytics, through Umami Cloud. This is the only place to turn it on.
//
// Paste the website ID between the quotes. It looks like
// '94db1cb1-74f4-4a40-ad6c-962362670409'. While it is empty, nothing is loaded
// and nothing is sent. The "Your data" text on the About page follows along.
export const UMAMI_WEBSITE_ID = '1e8925d0-a775-49bb-a007-8ad041dba7f9';

const SCRIPT = 'https://cloud.umami.is/script.js';

let umami;

/** Loads Umami's script the first time there is something to send. */
function loadUmami() {
  umami ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.dataset.websiteId = UMAMI_WEBSITE_ID;
    script.dataset.domains = 'jsdaily.org'; // nothing from localhost or a test address
    script.dataset.autoTrack = 'false';     // only our own events, no page views or clicks
    script.dataset.excludeSearch = 'true';
    script.onload = () => resolve(window.umami);
    script.onerror = reject;
    document.head.append(script);
  });
  return umami;
}

/**
 * Called with:
 *   'puzzle_finished'  { bug, found, tries }
 *   'played_3_days'            once per browser
 *   'finished_all'     { bugs }  once per browser for each size of the set
 */
export async function track(name, details) {
  if (!UMAMI_WEBSITE_ID) return;
  try {
    await (await loadUmami()).track(name, details);
  } catch { /* blocked or offline: the game must not notice */ }
}
