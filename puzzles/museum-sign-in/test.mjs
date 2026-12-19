export default async function ({ load, assert }) {
  const { finishSignIn } = await load();
  const account = 'https://www.citymuseum.example/account';
  const nextPage = (returnTo) => finishSignIn('a1b2', returnTo).headers.get('location');

  const response = finishSignIn('a1b2', '/tickets');
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), 'https://www.citymuseum.example/tickets');
  assert.equal(
    response.headers.get('set-cookie'),
    'session=a1b2; Domain=citymuseum.example; Path=/; Secure; HttpOnly; SameSite=Lax',
  );

  for (const ours of [
    'https://citymuseum.example/',
    'https://events.citymuseum.example/talks?page=2',
  ]) assert.equal(nextPage(ours), ours);

  for (const other of [
    null, '', 'https://', 'javascript:alert(1)',
    'http://www.citymuseum.example/', 'https://citymuseum.example.other.example/',
    'https://citymuseum.example@other.example/', '//other.example', '/\\other.example',
    'https://my-citymuseum.example/',
  ]) assert.equal(nextPage(other), account, `returnTo ${other}`);
}
