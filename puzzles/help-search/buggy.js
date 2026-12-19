import { track } from './analytics.js';

function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function setUpHelpSearch(input, articles, showList) {
  const logTerm = (term) => {
    if (term.length > 2) track('help_search', { term });
  };

  input.addEventListener('input', () => {
    const logWhenDone = debounce(logTerm, 800);
    const term = input.value.trim().toLowerCase();
    showList(articles.search(term));
    logWhenDone(term);
  });
}
