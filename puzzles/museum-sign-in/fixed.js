const DOMAIN = 'citymuseum.example';
const ACCOUNT_URL = `https://www.${DOMAIN}/account`;

function pickNextPage(returnTo) {
  if (!returnTo || !URL.canParse(returnTo, ACCOUNT_URL)) return ACCOUNT_URL;

  const url = new URL(returnTo, ACCOUNT_URL);
  const isOurs = `.${url.hostname}`.endsWith(`.${DOMAIN}`);
  return isOurs && url.protocol === 'https:' ? url.href : ACCOUNT_URL;
}

export function finishSignIn(sessionId, returnTo) {
  const cookie = [
    `session=${sessionId}`,
    `Domain=${DOMAIN}`,
    'Path=/; Secure; HttpOnly; SameSite=Lax',
  ].join('; ');

  return new Response(null, {
    status: 303,
    headers: { 'Set-Cookie': cookie, Location: pickNextPage(returnTo) },
  });
}
