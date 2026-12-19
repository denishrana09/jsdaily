export default async function ({ load, assert }) {
  const register = [
    { name: 'Smith Bakery', city: 'Leeds', registerNumber: '101', status: 'active' },
    { name: 'Smith & Sons', city: 'York', registerNumber: '102', status: 'active' },
    { name: 'Müller Druck', city: 'Bonn', registerNumber: '103', status: 'active' },
    { name: 'Old Müller', city: 'Bonn', registerNumber: '104', status: 'closed' },
  ];
  const { findCompanies } = await load({
    globals: {
      fetch: async (url) => {
        const query = new URL(url).searchParams;
        if (query.get('name') === 'crash') return new Response('', { status: 503 });
        const companies = register
          .filter((one) => one.name.includes(query.get('name')) && one.status === query.get('status'))
          .slice(0, Number(query.get('limit')));
        return Response.json({ companies });
      },
    },
  });

  assert.deepEqual(await findCompanies(' Sm '), []);
  assert.deepEqual(await findCompanies('Nobody'), []);
  assert.deepEqual(await findCompanies('Müller'), [{ value: '103', label: 'Müller Druck, Bonn' }]);
  assert.deepEqual(await findCompanies('Smith Bakery'), [{ value: '101', label: 'Smith Bakery, Leeds' }]);
  await assert.rejects(findCompanies('crash'), /503/);
  assert.deepEqual(await findCompanies('Smith & Sons'), [{ value: '102', label: 'Smith & Sons, York' }]);
}
