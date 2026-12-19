/**
 * The one place events leave the game. It does nothing yet: pick an analytics
 * tool, then send `name` and `details` to it from here.
 *
 * Called with:
 *   'puzzle_finished'  { n, found, tries, daily }
 *   'played_3_days'    {}   once per browser
 */
export function track(name, details = {}) { // eslint-disable-line no-unused-vars
}
