import { logIn } from './payroll-login.js';

const RENEW_EARLY = 30_000;
let saved = null;

export async function getAccessToken() {
  if (saved && Date.now() < saved.expiresAt - RENEW_EARLY) {
    return saved.token;
  }

  const token = await logIn();
  const [, payload] = token.split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());

  saved = { token, expiresAt: claims.exp * 1000 };
  return token;
}
