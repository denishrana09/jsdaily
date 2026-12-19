export default async function ({ load, assert }) {
  const { HarbourMap } = await load();
  const map = new HarbourMap();
  const find = (mmsi) => map.ships().find((ship) => ship.mmsi === mmsi);

  map.onReport({ mmsi: 1, name: 'Pilot 1', lat: 53.5, lon: 9.9 });
  for (let mmsi = 2; mmsi <= 200; mmsi++) map.onReport({ mmsi, lat: 53.6, lon: 9.8 });
  for (let i = 0; i < 70; i++) map.onReport({ mmsi: 1, lat: 53.5, lon: i });
  assert.equal(map.ships().length, 200);
  assert.equal(find(1).name, 'Pilot 1');
  assert.deepEqual(find(1).trail.map((point) => point.lon), Array.from({ length: 60 }, (_, i) => i + 10));

  map.onReport({ mmsi: 201, name: 'Vega', lat: 53.4, lon: 9.7 });
  assert.equal(map.ships().length, 200);
  assert.deepEqual(find(201), { mmsi: 201, name: 'Vega', trail: [{ lat: 53.4, lon: 9.7 }] });

  map.onReport({ mmsi: 1, lat: 53.5, lon: 70 });
  assert.equal(find(1).trail.length, 60);
  assert.equal(find(1).name, 'Pilot 1');
  assert.equal(find(2), undefined);
}
