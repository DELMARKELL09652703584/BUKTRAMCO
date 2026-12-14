import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { roleHasPermission } from '../config/permissions.js';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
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

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = {
      id: payload.sub,
      email: payload.email,
      fullName: payload.fullName,
      role: payload.role,
      organizationId: payload.organizationId,
      driverId: payload.driverId || null,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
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
