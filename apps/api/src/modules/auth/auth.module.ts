import crypto from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { eq } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import { loginSchema, logoutSchema, refreshTokenSchema, type LoginDto, type RefreshTokenDto } from '@buktramco/schemas';
import { ROLE_PERMISSIONS, type AppRole, type AuthUser } from '@buktramco/types';
import { loadEnv } from '../../config/env';
import { JwtAuthGuard, REVOKED_TOKEN_PREFIX } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DatabaseService } from '../../database/database.service';
import { appUsers } from '../../database/schema';
import { WS_TICKET_PREFIX } from '../../realtime/realtime.module';
import { RedisService } from '../../redis/redis.module';

interface DemoAccount {
  id: string;
  organizationId: string;
  fullName: string;
  email: string;
  role: AppRole;
  driverId: string | null;
  passwordPlain: string;
}

const LOCAL_SEED_USERS: DemoAccount[] = [
  {
    id: 'USR-PAX-01',
    organizationId: 'ORG-001',
    fullName: 'Alex Santos',
    email: 'alex.santos@passenger.ph',
    role: 'passenger',
    driverId: null,
    passwordPlain: 'buktramco2026',
  },
  {
    id: 'USR-DRV-01',
    organizationId: 'ORG-001',
    fullName: 'Juan Dela Cruz',
    email: 'driver1@buktramco.ph',
    role: 'driver',
    driverId: 'DRV-01',
    passwordPlain: 'buktramco2026',
  },
  {
    id: 'USR-DISP-01',
    organizationId: 'ORG-001',
    fullName: 'Maria Reyes',
    email: 'dispatch@buktramco.ph',
    role: 'dispatch',
    driverId: null,
    passwordPlain: 'buktramco2026',
  },
  {
    id: 'USR-ADMIN-01',
    organizationId: 'ORG-001',
    fullName: 'Cooperative Admin',
    email: 'admin@buktramco.ph',
    role: 'cooperative_admin',
    driverId: null,
    passwordPlain: 'buktramco2026',
  },
];

@Injectable()
export class AuthService {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  private signToken(user: AuthUser, type: 'access' | 'refresh'): string {
    const env = loadEnv();
    const expiresIn = (type === 'access' ? env.jwtAccessExpiresIn : env.jwtRefreshExpiresIn) as jwt.SignOptions['expiresIn'];
    return jwt.sign(
      {
        jti: crypto.randomUUID(),
        typ: type,
        sub: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        organizationId: user.organizationId,
        driverId: user.driverId,
      },
      env.jwtSecret,
      { expiresIn },
    );
  }

  private verifyPasswordHash(plain: string, storedHash: string): boolean {
    if (storedHash.startsWith('scrypt$')) {
      const [, salt, keyHex] = storedHash.split('$');
      if (!salt || !keyHex) return false;
      const derived = crypto.scryptSync(plain, salt, 64);
      const stored = Buffer.from(keyHex, 'hex');
      return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
    }
    return plain === storedHash;
  }

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.toLowerCase();
    let authedUser: AuthUser | null = null;

    if (this.dbService.db) {
      const [row] = await this.dbService.db
        .select()
        .from(appUsers)
        .where(eq(appUsers.email, normalizedEmail))
        .limit(1);
      if (row && row.isActive && this.verifyPasswordHash(dto.password, row.passwordHash)) {
        authedUser = {
          id: row.id,
          email: row.email,
          fullName: row.fullName,
          role: row.role as AppRole,
          organizationId: row.organizationId,
          driverId: row.driverId,
        };
      }
    } else {
      const seed = LOCAL_SEED_USERS.find(
        u => u.email.toLowerCase() === normalizedEmail && u.passwordPlain === dto.password,
      );
      if (seed) {
        authedUser = {
          id: seed.id,
          email: seed.email,
          fullName: seed.fullName,
          role: seed.role,
          organizationId: seed.organizationId,
          driverId: seed.driverId,
        };
      }
    }

    if (!authedUser) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    return {
      token: this.signToken(authedUser, 'access'),
      refreshToken: this.signToken(authedUser, 'refresh'),
      user: authedUser,
      permissions: ROLE_PERMISSIONS[authedUser.role] || [],
    };
  }

  async refresh(dto: RefreshTokenDto) {
    const env = loadEnv();
    let payload: jwt.JwtPayload;
    try {
      payload = jwt.verify(dto.refreshToken, env.jwtSecret) as jwt.JwtPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }
    if (payload.typ !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token type.');
    }
    if (payload.jti) {
      const revoked = await this.redis.getJson(`${REVOKED_TOKEN_PREFIX}${payload.jti}`);
      if (revoked) throw new UnauthorizedException('Refresh token has already been rotated or revoked.');
    }

    await this.revokeToken(dto.refreshToken);
    const user: AuthUser = {
      id: String(payload.sub),
      email: String(payload.email || ''),
      fullName: String(payload.fullName || ''),
      role: payload.role as AppRole,
      organizationId: String(payload.organizationId || 'ORG-001'),
      driverId: payload.driverId ? String(payload.driverId) : null,
    };

    return {
      token: this.signToken(user, 'access'),
      refreshToken: this.signToken(user, 'refresh'),
      user,
      permissions: ROLE_PERMISSIONS[user.role] || [],
    };
  }

  async revokeToken(token?: string): Promise<void> {
    if (!token) return;
    const decoded = jwt.decode(token) as jwt.JwtPayload | null;
    if (!decoded?.jti) return;
    const nowSec = Math.floor(Date.now() / 1000);
    const ttl = Math.max(60, (decoded.exp || nowSec + 3600) - nowSec);
    await this.redis.setJson(`${REVOKED_TOKEN_PREFIX}${decoded.jti}`, { revokedAt: new Date().toISOString() }, ttl);
  }

  async issueWsTicket(user: AuthUser): Promise<{ ticket: string; expiresInSeconds: number }> {
    const ticket = crypto.randomBytes(24).toString('hex');
    await this.redis.setJson(
      `${WS_TICKET_PREFIX}${ticket}`,
      {
        userId: user.id,
        role: user.role,
        organizationId: user.organizationId,
        driverId: user.driverId,
      },
      30,
    );
    return { ticket, expiresInSeconds: 30 };
  }
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 900_000 } })
  login(@Body(new ZodValidationPipe(loginSchema)) dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 900_000 } })
  refresh(@Body(new ZodValidationPipe(refreshTokenSchema)) dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Post('logout')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async logout(@Req() req: { accessToken?: string }, @Body(new ZodValidationPipe(logoutSchema)) body: { refreshToken?: string }) {
    await this.authService.revokeToken(req.accessToken);
    if (body.refreshToken) {
      await this.authService.revokeToken(body.refreshToken);
    }
    return { ok: true, message: 'Session revoked cleanly.' };
  }

  @Post('ws-ticket')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  wsTicket(@Req() req: { user: AuthUser }) {
    return this.authService.issueWsTicket(req.user);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  me(@Req() req: { user: AuthUser }) {
    return {
      user: req.user,
      permissions: ROLE_PERMISSIONS[req.user.role] || [],
    };
  }
}

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
