import { orders, subscriptions } from './db.js';
import { addWeeks } from './dates.js';

const PAGE_SIZE = 100;

export async function placeDueOrders(today) {
  let handled = 0;
  let due;

  do {
    due = await subscriptions.find(
      { paused: false, dueOn: { lte: today } },
      { orderBy: 'id', skip: handled, take: PAGE_SIZE }
    );
    for (const { id, coffees, gapWeeks } of due) {
      await orders.create({ subscriptionId: id, coffees, date: today });
      await subscriptions.update(id, { dueOn: addWeeks(today, gapWeeks) });
      handled += 1;
    }
  } while (due.length === PAGE_SIZE);
  return handled;
}
