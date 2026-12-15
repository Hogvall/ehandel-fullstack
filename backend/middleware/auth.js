import jwt from 'jsonwebtoken';
import { SESSION_COOKIE } from '../utils/session.js';

export function authenticateToken(req, res, next) {
  const token = req.cookies[SESSION_COOKIE];

  if (!token) {
    return res.status(401).json({ error: 'Du behöver logga in' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Din inloggning har gått ut. Logga in igen.' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Kräver administratörsbehörighet' });
  }

  next();
}