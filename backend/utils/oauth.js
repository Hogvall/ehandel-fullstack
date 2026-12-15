import crypto from 'node:crypto';

const FLOW_SECONDS = 10 * 60;

export function createOAuthFlow() {
  const state = crypto.randomBytes(32).toString('base64url');
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');

  return { state, verifier, challenge };
}

export function flowCookieOptions(path) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path,
    maxAge: FLOW_SECONDS * 1000,
  };
}
