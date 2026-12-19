const DAY = 24 * 60 * 60 * 1000;

const heldFor = (days) => {
  const cutoff = Date.now() - days * DAY;
  return (item) => Date.parse(item.foundAt) <= cutoff;
};

const RULES = {
  food: { isDue: heldFor(1), goesTo: 'bin' },
  clothes: { isDue: heldFor(30), goesTo: 'charity' },
  phone: { isDue: heldFor(90), goesTo: 'police' },
  other: { isDue: heldFor(60), goesTo: 'auction' },
};

export function planClearOut(items) {
  const plan = { bin: [], charity: [], police: [], auction: [] };
  for (const item of items) {
    const rule = RULES[item.kind] ?? RULES.other;
    if (rule.isDue(item)) plan[rule.goesTo].push(item.id);
  }
  return plan;
}
