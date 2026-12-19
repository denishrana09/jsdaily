const euros = new Intl.NumberFormat('en-IE', {
  style: 'currency',
  currency: 'EUR',
});

export function checkOut(bill, payments) {
  if (bill.invoiceTo) {
    return { done: true, note: `Invoice goes to ${bill.invoiceTo}` };
  }

  const paid = payments
    .filter((p) => p.status === 'captured')
    .reduce((sum, p) => sum + (p.refund ? -p.amount : p.amount), 0);

  if (Math.round(paid * 100) < Math.round(bill.total * 100)) {
    const left = euros.format(bill.total - paid);
    return { done: false, note: `${left} left to pay` };
  }
  return { done: true, note: 'Paid in full' };
}
