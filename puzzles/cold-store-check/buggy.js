const DEFAULT_LIMIT = 5;

// All temperatures are in °C. Readings arrive oldest first.
export function findProblems(units, readings) {
  const latest = new Map(readings.map((r) => [r.unitId, r.temperature]));

  return units.flatMap((unit) => {
    const temperature = latest.get(unit.id);
    if (temperature === undefined) {
      return [`${unit.name}: no reading`];
    }

    const limit = unit.limit || DEFAULT_LIMIT;
    if (temperature <= limit) return [];

    return [`${unit.name}: ${temperature} °C, the limit is ${limit} °C`];
  });
}
