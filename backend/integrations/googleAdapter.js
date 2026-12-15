import { z } from 'zod';
import { fetchWithTimeout, ExternalServiceError } from '../utils/fetchWithTimeout.js';

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

const tokenResponseSchema = z.object({
  id_token: z.string(),
});

const idTokenSchema = z.object({
  iss: z.string(),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.boolean(),
  name: z.string().optional(),
});

export function buildGoogleAuthUrl(state, codeChallenge) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: process.env.GOOGLE_CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  return `${AUTHORIZE_URL}?${params}`;
}

function decodeTokenPayload(idToken) {
  const payload = idToken.split('.')[1];
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
}

export async function exchangeGoogleCode(code, codeVerifier) {
  const response = await fetchWithTimeout('Google', TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: process.env.GOOGLE_CALLBACK_URL,
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
    }),
  });

  const tokens = tokenResponseSchema.safeParse(await response.json());
  if (!tokens.success) {
    throw new ExternalServiceError('Google', 'Google skickade ett oväntat svar.', { status: 502 });
  }

  const claims = idTokenSchema.safeParse(decodeTokenPayload(tokens.data.id_token));
  if (!claims.success) {
    throw new ExternalServiceError('Google', 'ID-token från Google saknar uppgifter.', { status: 502 });
  }

  const { iss, aud, exp, sub, email, email_verified: emailVerified, name } = claims.data;

  if (!GOOGLE_ISSUERS.includes(iss)) {
    throw new ExternalServiceError('Google', 'ID-token kommer inte från Google.', { status: 502 });
  }
  if (aud !== process.env.GOOGLE_CLIENT_ID) {
    throw new ExternalServiceError('Google', 'ID-token är inte utfärdad till den här shoppen.', { status: 502 });
  }
  if (exp * 1000 < Date.now()) {
    throw new ExternalServiceError('Google', 'ID-token har gått ut.', { status: 502 });
  }
  if (!emailVerified) {
    throw new ExternalServiceError('Google', 'E-postadressen är inte verifierad hos Google.', { status: 403 });
  }

  return { googleSub: sub, email, name: name || email.split('@')[0] };
}
