function toLevel(cell) {
  return cell === '' ? NaN : Number(cell.replace(',', '.'));
}

export function nitrateBySite(rows) {
  const bySite = Map.groupBy(rows, (row) => row.site);

  const sites = [...bySite].map(([site, visits]) => {
    const levels = visits
      .map((visit) => toLevel(visit.nitrate))
      .filter((level) => !Number.isNaN(level));
    const sum = levels.reduce((total, level) => total + level, 0);
    const average = levels.length > 0 ? sum / levels.length : null;

    return { site, visits: visits.length, average };
  });

  return sites.sort((a, b) => (b.average ?? -1) - (a.average ?? -1));
}
