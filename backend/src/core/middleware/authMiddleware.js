import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';
import { presence } from '../../features/notifications/services/presence.js';

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const { rows } = await pool.query(
      'SELECT id, name, email, role, status FROM users WHERE id = $1',
      [payload.id]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'User account not found' });
    }
    req.user = rows[0];
    presence.touch(req.user.id);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireApproved(req, res, next) {
  if (!req.user || req.user.status !== 'approved') {
    return res.status(403).json({ error: 'Account pending admin approval' });
  }
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    return next();
  };
}
