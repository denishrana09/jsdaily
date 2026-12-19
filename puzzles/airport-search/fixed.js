import { searchAirports } from './airports-api.js';

const toOption = ({ city, code }) => new Option(`${city} (${code})`, code);

export function setUpAirportSearch(input, list) {
  let timer;

  async function update() {
    const query = input.value.trim();
    if (query.length < 2) {
      list.replaceChildren();
      return;
    }
    const airports = await searchAirports(query);
    if (query !== input.value.trim()) return;
    list.replaceChildren(...airports.map(toOption));
  }

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(update, 200);
  });
}
