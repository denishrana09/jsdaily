const REGISTER_URL = 'https://register.example/api/companies';
const FILTERS = 'status=active&limit=20';

export async function findCompanies(text) {
  const name = text.trim();
  if (name.length < 3) return [];

  const url = `${REGISTER_URL}?${FILTERS}&name=${encodeURIComponent(name)}`;
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Trade register answered ${response.status}`);
  }

  const { companies } = await response.json();
  return companies.map((company) => ({
    value: company.registerNumber,
    label: `${company.name}, ${company.city}`,
  }));
}
