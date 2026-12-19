import { pool } from './db.js';

const TAKE = 'UPDATE parts SET qty = qty - $2 WHERE id = $1 AND qty >= $2';
const START = 'UPDATE repairs SET started_at = now() WHERE id = $1';
export const takePart = (id, qty, db = pool) => db.query(TAKE, [id, qty]);

export async function startRepair(repairId, parts) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const { id, qty } of parts) {
      const { rowCount } = await takePart(id, qty, client);
      if (rowCount === 0) throw new Error(`Not enough of part ${id}`);
    }
    await client.query(START, [repairId]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
