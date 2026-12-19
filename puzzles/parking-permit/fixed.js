import { log } from './log.js';
import { permits } from './permit-store.js';

// PATCH /permits/:id
export async function changePlate(req, res) {
  const { user } = req;
  const input = String(req.body?.plate ?? '');
  const plate = input.replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{2,8}$/.test(plate)) {
    return res.status(400).json({ error: 'Please check the plate' });
  }

  const permit = await permits.find(req.params.id);
  if (!permit) return res.status(404).json({ error: 'No such permit' });

  if (permit.residentId !== user.id && user.role !== 'clerk') {
    log.warn(`User ${user.id} tried to change permit ${permit.id}`);
    return res.status(403).json({ error: 'This is not your permit' });
  }

  res.json(await permits.update(permit.id, { plate }));
}
