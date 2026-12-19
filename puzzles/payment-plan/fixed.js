// firstDue is the Date the patient picked.
export function paymentPlan({ totalCents, months, firstDue }) {
  const share = Math.floor(totalCents / months);
  const leftover = totalCents % months;

  return Array.from({ length: months }, (_, i) => {
    const due = new Date(firstDue);
    due.setMonth(due.getMonth() + i);
    if (due.getDate() !== firstDue.getDate()) due.setDate(0);

    return {
      label: `Instalment ${i + 1} of ${months}`,
      amountCents: i < leftover ? share + 1 : share,
      due,
    };
  });
}
