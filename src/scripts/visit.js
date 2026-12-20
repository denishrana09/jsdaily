// On every page: counts the page view, and says once per tab that somebody is
// there. A bot can load a page, but it rarely moves a mouse, touches or types.

import { track } from '../lib/track.js';

const KEY = 'jsdaily.active';
const SIGNS = ['pointermove', 'pointerdown', 'wheel', 'keydown'];

const storage = () => { try { return globalThis.sessionStorage ?? null; } catch { return null; } };

function onSign(event) {
  if (!event.isTrusted) return; // made by a script, not by a hand
  SIGNS.forEach((sign) => window.removeEventListener(sign, onSign));
  try { storage()?.setItem(KEY, '1'); } catch { /* sent again on the next page */ }
  track('visitor_active');
}

track();
if (!storage()?.getItem(KEY)) {
  SIGNS.forEach((sign) => window.addEventListener(sign, onSign, { passive: true }));
}
