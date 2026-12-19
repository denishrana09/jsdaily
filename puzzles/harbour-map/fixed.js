const MAX_SHIPS = 200;
const TRAIL_LENGTH = 60;

export class HarbourMap {
  #ships = new Map();

  onReport({ mmsi, name, lat, lon }) {
    const known = this.#ships.get(mmsi);
    this.#ships.delete(mmsi);
    this.#ships.set(mmsi, {
      name: name ?? known?.name,
      trail: [...(known?.trail ?? []), { lat, lon }].slice(-TRAIL_LENGTH),
    });

    if (this.#ships.size > MAX_SHIPS) {
      this.#ships.delete(this.#ships.keys().next().value);
    }
  }

  ships() {
    return Array.from(this.#ships, ([mmsi, ship]) => ({ mmsi, ...ship }));
  }
}
