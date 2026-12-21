import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function sessionVersion(user) {
  return crypto.createHmac('sha256', env.jwtSecret).update(user.passwordHash || '').digest('hex');
}

export function sessionIsCurrent(user, claims) {
  return Boolean(user && user.id === claims.sub && user.isActive !== false
    && claims.version === sessionVersion(user) && user.role === claims.role
    && user.organizationId === claims.organizationId && claims.exp * 1000 > Date.now()
    && (user.role !== 'driver' || (user.driverId && user.driverId === claims.driverId)));
}
