import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { startSession, endSession } from '../utils/session.js';
import { createOAuthFlow, flowCookieOptions } from '../utils/oauth.js';
import { buildGoogleAuthUrl, exchangeGoogleCode } from '../integrations/googleAdapter.js';
import { buildGitHubAuthUrl, exchangeGitHubCode, isAllowedAdmin } from '../integrations/githubAdapter.js';

const router = express.Router();

const GOOGLE_FLOW_COOKIE = 'google_oauth';
const GOOGLE_FLOW_PATH = '/api/auth/google';
const GITHUB_FLOW_COOKIE = 'github_oauth';
const GITHUB_FLOW_PATH = '/api/auth/github';

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Namn, e-post och lösenord krävs' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Lösenordet måste vara minst 6 tecken' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);

    if (existing.length > 0) {
      return res.status(409).json({ error: 'E-postadressen används redan' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, 'customer']
    );

    const user = { id: result.insertId, name, email, role: 'customer' };
    startSession(res, user);
    res.status(201).json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Kunde inte registrera användaren' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'E-post och lösenord krävs' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Fel e-post eller lösenord' });
    }

    const found = rows[0];

    if (!found.password_hash) {
      return res.status(401).json({ error: 'Det här kontot loggar in med Google. Använd knappen "Logga in med Google".' });
    }

    const passwordMatches = await bcrypt.compare(password, found.password_hash);

    if (!passwordMatches) {
      return res.status(401).json({ error: 'Fel e-post eller lösenord' });
    }

    const user = { id: found.id, name: found.name, email: found.email, role: found.role };
    startSession(res, user);
    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Kunde inte logga in' });
  }
});

router.get('/google', (req, res) => {
  const { state, verifier, challenge } = createOAuthFlow();

  res.cookie(GOOGLE_FLOW_COOKIE, { state, verifier }, flowCookieOptions(GOOGLE_FLOW_PATH));
  res.redirect(buildGoogleAuthUrl(state, challenge));
});

router.get('/google/callback', async (req, res) => {
  const flow = req.cookies[GOOGLE_FLOW_COOKIE];
  const { code, state, error } = req.query;

  res.clearCookie(GOOGLE_FLOW_COOKIE, flowCookieOptions(GOOGLE_FLOW_PATH));

  if (error) {
    return res.redirect('/logga-in?fel=avbruten');
  }

  if (!flow || !code || typeof state !== 'string' || state !== flow.state) {
    return res.redirect('/logga-in?fel=ogiltig');
  }

  try {
    const profile = await exchangeGoogleCode(code, flow.verifier);
    const user = await findOrCreateGoogleUser(profile);

    if (!user) {
      return res.redirect('/logga-in?fel=epost-finns');
    }

    startSession(res, user);
    res.redirect('/');
  } catch (err) {
    console.error('[Google]', err.message);
    res.redirect('/logga-in?fel=google');
  }
});

async function findOrCreateGoogleUser({ googleSub, email, name }) {
  const [bySub] = await pool.query(
    'SELECT id, name, email, role FROM users WHERE google_sub = ?',
    [googleSub]
  );

  if (bySub.length > 0) {
    return bySub[0];
  }

  const [byEmail] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);

  if (byEmail.length > 0) {
    return null;
  }

  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, google_sub) VALUES (?, ?, NULL, ?, ?)',
    [name, email, 'customer', googleSub]
  );

  return { id: result.insertId, name, email, role: 'customer' };
}

router.get('/github', (req, res) => {
  const { state, verifier, challenge } = createOAuthFlow();

  res.cookie(GITHUB_FLOW_COOKIE, { state, verifier }, flowCookieOptions(GITHUB_FLOW_PATH));
  res.redirect(buildGitHubAuthUrl(state, challenge));
});

router.get('/github/callback', async (req, res) => {
  const flow = req.cookies[GITHUB_FLOW_COOKIE];
  const { code, state, error } = req.query;

  res.clearCookie(GITHUB_FLOW_COOKIE, flowCookieOptions(GITHUB_FLOW_PATH));

  if (error) {
    return res.redirect('/logga-in?fel=avbruten');
  }

  if (!flow || !code || typeof state !== 'string' || state !== flow.state) {
    return res.redirect('/logga-in?fel=ogiltig');
  }

  try {
    const profile = await exchangeGitHubCode(code, flow.verifier);

    if (!isAllowedAdmin(profile.login)) {
      console.warn(`[GitHub] Nekad admininloggning för ${profile.login}`);
      return res.redirect('/logga-in?fel=inte-admin');
    }

    const user = await upsertGitHubAdmin(profile);
    startSession(res, user);
    res.redirect('/admin/ordrar');
  } catch (err) {
    console.error('[GitHub]', err.message);
    res.redirect('/logga-in?fel=github');
  }
});

async function upsertGitHubAdmin({ githubId, login, name }) {
  const [rows] = await pool.query('SELECT id, name, email FROM users WHERE github_id = ?', [githubId]);

  if (rows.length > 0) {
    await pool.query("UPDATE users SET role = 'admin', github_login = ? WHERE id = ?", [login, rows[0].id]);
    return { ...rows[0], role: 'admin' };
  }

  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, github_id, github_login) VALUES (?, NULL, NULL, ?, ?, ?)',
    [name, 'admin', githubId, login]
  );

  return { id: result.insertId, name, email: null, role: 'admin' };
}

router.get('/me', authenticateToken, async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, email, role FROM users WHERE id = ?', [req.user.id]);

  if (rows.length === 0) {
    endSession(res);
    return res.status(401).json({ error: 'Kontot finns inte längre' });
  }

  res.json({ user: rows[0] });
});

router.post('/logout', (req, res) => {
  endSession(res);
  res.json({ message: 'Du är utloggad' });
});

export default router;
