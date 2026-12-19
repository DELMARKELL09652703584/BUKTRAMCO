import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import type { AppRole, AuthUser } from '@buktramco/types';
import { loadEnv } from '../../config/env';
import { RedisService } from '../../redis/redis.module';

export const REVOKED_TOKEN_PREFIX = 'auth:revoked:';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly redis: RedisService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const header = String(req.headers?.authorization || '');
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      throw new UnauthorizedException('Authentication required. Please sign in.');
    }

    try {
      const env = loadEnv();
      const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
      if (payload.typ && payload.typ !== 'access') {
        throw new UnauthorizedException('Invalid access token type.');
      }
      if (payload.jti) {
        const revoked = await this.redis.getJson(`${REVOKED_TOKEN_PREFIX}${payload.jti}`);
        if (revoked) {
          throw new UnauthorizedException('Session token has been revoked.');
        }
      }

      const user: AuthUser = {
        id: String(payload.sub),
        jti: payload.jti ? String(payload.jti) : null,
        email: String(payload.email || ''),
        fullName: String(payload.fullName || ''),
        role: payload.role as AppRole,
        organizationId: String(payload.organizationId || 'ORG-001'),
        driverId: payload.driverId ? String(payload.driverId) : null,
      };
      req.user = user;
      req.accessToken = token;
      return true;
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException('Invalid or expired session token.');
    }
  }
}
