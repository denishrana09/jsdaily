export default async function ({ load, assert }) {
  const start = Date.UTC(2026, 2, 4, 1, 0, 0);
  let now = start;
  let logins = 0;
  const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const { getAccessToken } = await load({
    modules: {
      './payroll-login.js': {
        logIn: async () => {
          logins++;
          return `${part({ alg: 'RS256' })}.${part({ sub: 'job', n: logins, exp: now / 1000 + 3600 })}.c2ln`;
        },
      },
    },
    globals: { Date: class extends Date { static now() { return now; } } },
  });

  const first = await getAccessToken();
  now = start + 3_560_000;
  assert.equal(await getAccessToken(), first);
  assert.equal(logins, 1);
  now = start + 3_580_000;
  assert.notEqual(await getAccessToken(), first);
  assert.equal(logins, 2);
}
