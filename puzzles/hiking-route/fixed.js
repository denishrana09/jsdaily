const lengthOf = (leg) => leg.metres;

function formatKm(metres, decimals = 1) {
  return `${(metres / 1000).toFixed(decimals)} km`;
}

export function routeCard(route) {
  const lengths = route.legs.map(lengthOf);
  const total = lengths.reduce((sum, metres) => sum + metres, 0);

  return {
    name: route.name,
    total: formatKm(total, 0),
    longest: formatKm(Math.max(...lengths)),
    legs: lengths.map((metres) => formatKm(metres)),
  };
}
