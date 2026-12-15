import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { startSession, endSession } from '../utils/session.js';

const router = express.Router();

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