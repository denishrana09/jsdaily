const MAX_LOANS = 12;
const MAX_FINES_CENTS = 1000;

const rules = [
  ['Card has expired', (member, today) => member.cardValidUntil < today],
  ['Too many books', (member) => member.loans.length >= MAX_LOANS],
  ['Late books', ({ loans }, today) => loans.some((l) => l.dueOn < today)],
  ['Unpaid fines', (member) => member.finesCents > MAX_FINES_CENTS],
];

export function loanProblem(member, today) {
  for (const [message, applies] of rules) {
    if (applies(member, today)) return message;
  }

  return null;
}
