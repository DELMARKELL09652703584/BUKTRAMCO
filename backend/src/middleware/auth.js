import crypto from 'node:crypto';
import { readState } from '../services/store.js';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { roleHasPermission } from '../config/permissions.js';

function sessionVersion(user) {
  return crypto.createHmac('sha256', env.jwtSecret).update(user.passwordHash || '').digest('hex');
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      version: sessionVersion(user),
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organizationId: user.organizationId,
      driverId: user.driverId || null,
    },
    env.jwtSecret,
    { expiresIn: '12h' },
  );
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    organizationId: user.organizationId,
    fullName: user.fullName,
    email: user.email,
    phoneMasked: user.phoneMasked,
    role: user.role,
    driverId: user.driverId || null,
    ra10173ConsentAt: user.ra10173ConsentAt || null,
  };
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Session expired. Sign in again.' });
  }
  const state = await readState();
  const user = state.users.find(u => u.id === payload.sub && u.isActive !== false);
  if (!user || payload.version !== sessionVersion(user) || user.role !== payload.role
      || user.organizationId !== payload.organizationId || (user.role === 'driver' && !user.driverId)) {
    return res.status(401).json({ error: 'Your account has changed. Sign in again.' });
  }
  req.user = sanitizeUser(user);
  req.authState = state;
  return next();
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roleHasPermission(req.user.role, permission)) {
      return res.status(403).json({
        error: `Access denied for role '${req.user.role}'. Missing permission: ${permission}.`,
      });
    }
    return next();
  };
}
