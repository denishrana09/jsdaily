const DAY_FORMAT = { weekday: 'long', month: 'long', day: 'numeric' };

// invoice.dueDate comes from the API as 'YYYY-MM-DD'
export function paymentReminder(invoice) {
  const due = new Date(`${invoice.dueDate}T00:00`);
  const weekday = due.getDay();

  if (weekday === 6) due.setDate(due.getDate() + 2);
  if (weekday === 0) due.setDate(due.getDate() + 1);

  const label = due.toLocaleDateString('en-US', DAY_FORMAT);
  return `Invoice ${invoice.number} is due on ${label}.`;
}
