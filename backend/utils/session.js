import jwt from 'jsonwebtoken';

export const SESSION_COOKIE = 'session';

const SESSION_SECONDS = 8 * 60 * 60;

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

export function startSession(res, user) {
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: SESSION_SECONDS,
  });

  res.cookie(SESSION_COOKIE, token, { ...sessionCookieOptions, maxAge: SESSION_SECONDS * 1000 });
}

export function endSession(res) {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
}