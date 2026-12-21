import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { roleHasPermission } from '../config/permissions';
import { cacheDel, cacheGet, cacheSet } from '../services/cacheService';

const REVOKED_PREFIX = 'auth:revoked:';
const WS_TICKET_PREFIX = 'auth:ws-ticket:';

function buildTokenClaims(user, type) {
  return {
    jti: crypto.randomUUID(),
    typ: type,
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    organizationId: user.organizationId,
    driverId: user.driverId || null,
  };
}

export function signAccessToken(user) {
  return jwt.sign(
    buildTokenClaims(user, 'access'),
    env.jwtSecret,
    { expiresIn: env.jwtAccessExpiresIn as any },
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    buildTokenClaims(user, 'refresh'),
    env.jwtSecret,
    { expiresIn: env.jwtRefreshExpiresIn as any },
  );
}

// Backward-compatible alias used across routes and tests
export function signAuthToken(user) {
  return signAccessToken(user);
}

export async function revokeToken(token) {
  if (!token) return;
  try {
    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' || !decoded.jti) return;
    const nowSec = Math.floor(Date.now() / 1000);
    const remainingSec = Math.max(60, (decoded.exp || nowSec + 3600) - nowSec);
    await cacheSet(`${REVOKED_PREFIX}${decoded.jti}`, { revokedAt: new Date().toISOString() }, remainingSec);
  } catch {
    // Ignore malformed token on logout
  }
}

export async function isTokenRevoked(jti) {
  if (!jti) return false;
  const entry = await cacheGet(`${REVOKED_PREFIX}${jti}`);
  return Boolean(entry);
}

export async function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.jwtSecret) as any;
  if (payload.typ && payload.typ !== 'access') {
    throw new Error('Invalid token type.');
  }
  if (await isTokenRevoked(payload.jti)) {
    throw new Error('Token has been revoked.');
  }
  return {
    id: payload.sub,
    jti: payload.jti || null,
    email: payload.email,
    fullName: payload.fullName,
    role: payload.role,
    organizationId: payload.organizationId,
    driverId: payload.driverId || null,
  };
}

export async function verifyRefreshToken(token) {
  const payload = jwt.verify(token, env.jwtSecret) as any;
  if (payload.typ !== 'refresh') {
    throw new Error('Invalid refresh token.');
  }
  if (await isTokenRevoked(payload.jti)) {
    throw new Error('Refresh token has been revoked.');
  }
  return payload;
}

/**
 * Issues a single-use, 30-second WebSocket authentication ticket so clients
 * never need to place long-lived JWTs in WebSocket URL query strings.
 */
export async function issueWsTicket(user) {
  const ticket = crypto.randomBytes(24).toString('hex');
  await cacheSet(
    `${WS_TICKET_PREFIX}${ticket}`,
    {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organizationId: user.organizationId,
      driverId: user.driverId || null,
    },
    30,
  );
  return ticket;
}

export async function consumeWsTicket(ticket) {
  if (!ticket) return null;
  const key = `${WS_TICKET_PREFIX}${ticket}`;
  const meta = await cacheGet(key);
  if (!meta) return null;
  await cacheDel(key);
  return meta;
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
  try {
    req.user = await verifyAccessToken(token);
    req.accessToken = token;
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
