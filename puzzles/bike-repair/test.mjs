// A small stand-in for a `pg` pool. Each client keeps its own changes until it
// commits; a query on the pool itself is saved at once.
function fakePool(stock) {
  const saved = { stock, started: [] };
  let out = 0;

  const run = (data, sql, [id, qty]) => {
    if (sql.startsWith('UPDATE repairs')) {
      data.started.push(id);
      return { rowCount: 1 };
    }
    if (!(data.stock[id] >= qty)) return { rowCount: 0 };
    data.stock[id] -= qty;
    return { rowCount: 1 };
  };

  return {
    saved,
    clientsOut: () => out,
    query: async (sql, values) => run(saved, sql, values),
    connect: async () => {
      let pending = null;
      out++;
      return {
        async query(sql, values) {
          if (sql === 'BEGIN') pending = [];
          else if (sql === 'ROLLBACK') pending = null;
          else if (sql === 'COMMIT') {
            pending.forEach((change) => run(saved, ...change));
            pending = null;
          } else {
            // What this client sees: the saved data plus its own changes.
            const view = structuredClone(saved);
            pending.forEach((change) => run(view, ...change));
            pending.push([sql, values]);
            return run(view, sql, values);
          }
        },
        release() { out--; },
      };
    },
  };
}

export default async function ({ load, assert }) {
  const pool = fakePool({ 'brake-pads': 10, chain: 1, tube: 5 });
  const { startRepair, takePart } = await load({ modules: { './db.js': { pool } } });
  const { stock, started } = pool.saved;

  await takePart('tube', 1);
  assert.equal(stock.tube, 4);

  await startRepair('r1', [{ id: 'chain', qty: 1 }, { id: 'tube', qty: 2 }]);
  assert.deepEqual(started, ['r1']);
  assert.deepEqual(stock, { 'brake-pads': 10, chain: 0, tube: 2 });

  const parts = [{ id: 'brake-pads', qty: 2 }, { id: 'chain', qty: 1 }];
  await assert.rejects(startRepair('r2', parts), /Not enough of part chain/);
  assert.deepEqual(started, ['r1']);
  assert.equal(pool.clientsOut(), 0);
  assert.equal(stock['brake-pads'], 10);
}
