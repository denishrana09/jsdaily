export default async function ({ load, assert }) {
  const { loanProblem } = await load();
  const today = '2026-03-04';
  const loans = (count, dueOn = today) => Array.from({ length: count }, () => ({ dueOn }));
  const member = { cardValidUntil: today, loans: loans(11), finesCents: 1000 };

  assert.equal(loanProblem(member, today), null);
  assert.equal(loanProblem({ ...member, cardValidUntil: '2025-11-30' }, today), 'Card has expired');
  assert.equal(loanProblem({ ...member, loans: loans(12) }, today), 'Too many books');
  assert.equal(loanProblem({ ...member, loans: loans(1, '2026-03-03') }, today), 'Late books');
  assert.equal(loanProblem({ ...member, finesCents: 1001 }, today), 'Unpaid fines');
  assert.equal(loanProblem({ ...member, loans: loans(12), finesCents: 1001 }, today), 'Too many books');
}
