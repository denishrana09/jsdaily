// Analytics, through Umami Cloud. This is the only place to turn it on.
//
// Paste the website ID between the quotes. It looks like
// '94db1cb1-74f4-4a40-ad6c-962362670409'. While it is empty, nothing is loaded
// and nothing is sent. The "Your data" text on the About page follows along.
//
// "Who is visiting?" in DEPLOY.md says how to tell people from bots with this.
export const UMAMI_WEBSITE_ID = '1e8925d0-a775-49bb-a007-8ad041dba7f9';

// Umami's script and its events go through this site's own address, by
// worker/index.js, so that blockers which list Umami's addresses don't stop them.
const PROXY = '/jsd';
const HOST = 'jsdaily.org'; // nothing is loaded on localhost or a test address

let umami;

/**
 * Put on every page view and event, to filter by in Umami. Umami itself drops
 * bots that give their name, such as Googlebot. This marks the ones that drive a
 * browser and admit it. The rest can't be told from a person here: for those,
 * look at whether 'visitor_active' was sent.
 */
const trafficTag = () =>
  navigator.webdriver || /headless/i.test(navigator.userAgent) ? 'automated' : 'browser';

/** Loads Umami's script once. It counts the page view by itself. */
function loadUmami() {
  umami ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${PROXY}/s.js`;
    script.dataset.hostUrl = PROXY;
    script.dataset.websiteId = UMAMI_WEBSITE_ID;
    script.dataset.tag = trafficTag();
    script.onload = () => resolve(window.umami);
    script.onerror = () => {
      umami = undefined; // so the next event tries again
      script.remove();
      reject(new Error('Umami did not load'));
    };
    document.head.append(script);
  });
  return umami;
}

/**
 * Called with:
 *   'visitor_active'           once per tab, see visit.js
 *   'bug_started'     { bug }  the first line checked
 *   'puzzle_finished' { bug, found, tries }
 *   'result_shared'   { of }   'bug 12' or 'all bugs'
 *   'played_3_days'            once per browser
 *   'finished_all'    { bugs } once per browser for each size of the set
 *
 * Without a name it only counts the page view. Umami's free plan has 100,000
 * events a month, and each detail in the braces counts as one more.
 *
 * True if it was handed to Umami, false if Umami is off, blocked or not loaded.
 */
export async function track(name, details) {
  if (!UMAMI_WEBSITE_ID || location.hostname !== HOST) return false;
  try {
    const { track: send } = await loadUmami();
    if (name) await send(name, details);
    return true;
  } catch { return false; /* blocked or offline: the game must not notice */ }
}
