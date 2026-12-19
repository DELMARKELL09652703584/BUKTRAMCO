import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { ROLE_PERMISSIONS } from '../config/permissions.js';
import { hashPassword, verifyPassword } from '../data/seedState.js';
import {
  issueWsTicket,
  requireAuth,
  revokeToken,
  sanitizeUser,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { cacheDel, cacheGet, cacheSet } from '../services/cacheService.js';
import { getIntegrationStatus, hasEmailOtpProvider, hasOtpProvider, sendVerificationCode } from '../services/otpDelivery.js';
import { pushAudit, readState, removeOptionalSavedPlace, updateState } from '../services/store.js';

const router = Router();
const RESET_TTL_SEC = 10 * 60;
const MAX_OTP_ATTEMPTS = 5;

const loginSchema = z.object({
  email: z.string().trim().email('Valid email and password are required.'),
  password: z.string().min(1, 'Email and password are required.'),
});

const registerOtpSchema = z.object({
  email: z.string().trim().email('Email address is required for verification.'),
  phone: z.string().trim().max(32).optional().default(''),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name, email, and password are required.').max(120),
  email: z.string().trim().email('Full name, email, and password are required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  phone: z.string().trim().max(32).optional().default(''),
  ra10173Consent: z.boolean().refine(v => v === true, {
    message: 'RA 10173 privacy consent is required to create a passenger account.',
  }),
  otpCode: z.string().trim().max(12).optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required.'),
});

const logoutSchema = z.object({
  refreshToken: z.string().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password and new password are required.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.').max(128),
});

const forgotRequestSchema = z.object({
  email: z.string().trim().email('Registered email address is required.'),
});

const forgotResetSchema = z.object({
  email: z.string().trim().email('Email, 6-digit reset code, and new password are required.'),
  code: z.string().trim().min(1, 'Email, 6-digit reset code, and new password are required.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.').max(128),
});

const savedPlaceSchema = z.object({
  label: z.string().trim().min(1, 'Place label and address are required.').max(80),
  address: z.string().trim().min(1, 'Place label and address are required.').max(240),
});

function hashResetCode(code) {
  return crypto.createHash('sha256').update(String(code).trim()).digest('hex');
}

function otpCacheKey(kind, email) {
  return `auth:otp:${kind}:${email}`;
}

router.get('/demo-accounts', async (_req, res, next) => {
  try {
    // Security: never expose user accounts/emails when demo switching is disabled (production)
    let accounts = [];
    if (env.allowDemoSwitch) {
      const state = await readState();
      accounts = state.users.map(u => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        role: u.role,
        driverId: u.driverId || null,
        organizationId: u.organizationId,
      }));
    }
    res.json({
      allowDemoSwitch: env.allowDemoSwitch,
      otpProviderConfigured: hasOtpProvider(),
      requireRegistrationOtp: env.requireRegistrationOtp && hasOtpProvider(),
      integrations: getIntegrationStatus(),
      accounts,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const state = await readState();
    const user = state.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.isActive !== false);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    await updateState(s => {
      pushAudit(s, user, 'auth.login', 'user', user.id, { email: user.email, role: user.role });
    });
    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    return res.json({
      token,
      refreshToken,
      user: sanitizeUser(user),
      permissions: ROLE_PERMISSIONS[user.role] || [],
    });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', authRateLimiter, validateBody(refreshSchema), async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    let payload;
    try {
      payload = await verifyRefreshToken(refreshToken);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired refresh token.' });
    }
    const state = await readState();
    const user = state.users.find(u => u.id === payload.sub && u.isActive !== false);
    if (!user) {
      return res.status(401).json({ error: 'Account is no longer active.' });
    }
    // Rotate refresh token: revoke the used one and issue a fresh pair
    await revokeToken(refreshToken);
    const newAccessToken = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user);
    return res.json({
      token: newAccessToken,
      refreshToken: newRefreshToken,
      user: sanitizeUser(user),
      permissions: ROLE_PERMISSIONS[user.role] || [],
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', requireAuth, validateBody(logoutSchema), async (req, res, next) => {
  try {
    await revokeToken(req.accessToken);
    if (req.body.refreshToken) {
      await revokeToken(req.body.refreshToken);
    }
    return res.json({ ok: true, message: 'Session revoked cleanly.' });
  } catch (err) {
    next(err);
  }
});

router.post('/ws-ticket', requireAuth, async (req, res, next) => {
  try {
    const ticket = await issueWsTicket(req.user);
    return res.json({ ticket, expiresInSeconds: 30 });
  } catch (err) {
    next(err);
  }
});

router.post('/register/request-otp', authRateLimiter, validateBody(registerOtpSchema), async (req, res, next) => {
  try {
    const normalizedEmail = req.body.email.toLowerCase();
    const { phone } = req.body;
    if (!hasOtpProvider() && !env.isTestRun) {
      return res.json({
        ok: true,
        otpProviderConfigured: false,
        otpRequired: false,
        message: 'Direct registration is active (configure SEMAPHORE_API_KEY or RESEND_API_KEY in environment to enforce SMS/Email OTP).',
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    await cacheSet(
      otpCacheKey('register', normalizedEmail),
      {
        codeHash: hashResetCode(code),
        attempts: 0,
      },
      RESET_TTL_SEC,
    );

    const delivery = hasOtpProvider() && !env.isTestRun
      ? await sendVerificationCode({
        email: normalizedEmail,
        phone,
        code,
        purpose: 'registration',
      })
      : { delivered: false, channel: 'test-code' };

    return res.json({
      ok: true,
      otpProviderConfigured: hasOtpProvider(),
      otpRequired: true,
      delivery: delivery.channel,
      ...(env.allowDemoSwitch ? { testOtpCode: code } : {}),
      message: '6-digit OTP sent. Enter the code below to complete registration.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/register', authRateLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { fullName, email, password, phone, otpCode } = req.body;
    const normalizedEmail = email.toLowerCase();
    const key = otpCacheKey('register', normalizedEmail);
    const pendingOtp = await cacheGet(key);
    const mustVerifyOtp = Boolean(pendingOtp) || (env.requireRegistrationOtp && hasOtpProvider());
    if (mustVerifyOtp) {
      if (!pendingOtp) {
        return res.status(400).json({ error: 'OTP expired or not requested. Click Send OTP first.' });
      }
      if ((pendingOtp.attempts || 0) >= MAX_OTP_ATTEMPTS) {
        await cacheDel(key);
        return res.status(429).json({ error: 'Too many invalid OTP attempts. Request a new code.' });
      }
      const candidateHash = Buffer.from(hashResetCode(otpCode || ''), 'hex');
      const storedHash = Buffer.from(pendingOtp.codeHash, 'hex');
      if (candidateHash.length !== storedHash.length || !crypto.timingSafeEqual(candidateHash, storedHash)) {
        await cacheSet(key, { ...pendingOtp, attempts: (pendingOtp.attempts || 0) + 1 }, RESET_TTL_SEC);
        return res.status(400).json({ error: 'Invalid 6-digit registration OTP code.' });
      }
      await cacheDel(key);
    }

    const created = await updateState(s => {
      if (s.users.some(u => u.email.toLowerCase() === normalizedEmail)) {
        return { conflict: true };
      }
      const digits = String(phone || '0000').replace(/\D/g, '').slice(-4) || '0000';
      const user = {
        id: `USR-PAX-${Date.now().toString(36).toUpperCase()}`,
        organizationId: 'ORG-001',
        fullName,
        email: normalizedEmail,
        phoneMasked: `+63 *** *** ${digits}`,
        role: 'passenger',
        driverId: null,
        passwordHash: hashPassword(password),
        ra10173ConsentAt: new Date().toISOString(),
        isActive: true,
      };
      s.users.push(user);
      pushAudit(s, user, 'auth.register', 'user', user.id, { role: 'passenger' });
      return { user };
    });

    if (created.conflict) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }
    const token = signAccessToken(created.user);
    const refreshToken = signRefreshToken(created.user);
    return res.status(201).json({
      token,
      refreshToken,
      user: sanitizeUser(created.user),
      permissions: ROLE_PERMISSIONS.passenger,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/demo-switch', async (req, res, next) => {
  try {
    if (!env.allowDemoSwitch) {
      return res.status(403).json({ error: 'Demo role switching is disabled in production mode.' });
    }
    const { userId, role, driverId } = req.body || {};
    const state = await readState();
    let user = null;
    if (userId) {
      user = state.users.find(u => u.id === userId);
    } else if (driverId) {
      user = state.users.find(u => u.role === 'driver' && u.driverId === driverId);
      if (!user) {
        const drv = state.drivers.find(d => d.id === driverId);
        if (drv) {
          user = {
            id: `USR-${drv.id}`,
            organizationId: drv.organizationId,
            fullName: drv.name,
            email: `${drv.id.toLowerCase()}@buktramco.ph`,
            phoneMasked: drv.phoneMasked,
            role: 'driver',
            driverId: drv.id,
          };
        }
      }
    } else if (role) {
      user = state.users.find(u => u.role === role || (role === 'management' && u.role === 'operations_manager'));
    }
    if (!user) {
      return res.status(404).json({ error: 'Requested demo account was not found.' });
    }
    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    return res.json({
      token,
      refreshToken,
      user: sanitizeUser(user),
      permissions: ROLE_PERMISSIONS[user.role] || [],
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({
    user: req.user,
    permissions: ROLE_PERMISSIONS[req.user.role] || [],
  });
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const { fullName, phone, ra10173Consent } = req.body || {};
    const result = await updateState(s => {
      const user = s.users.find(u => u.id === req.user.id);
      if (!user) return { status: 404, error: 'User profile not found.' };
      if (fullName?.trim()) user.fullName = fullName.trim();
      if (phone?.trim()) {
        const digits = String(phone).replace(/\D/g, '').slice(-4) || '0000';
        user.phoneMasked = `+63 *** *** ${digits}`;
      }
      if (ra10173Consent) user.ra10173ConsentAt = new Date().toISOString();
      pushAudit(s, req.user, 'auth.profile_update', 'user', user.id, { fullName: user.fullName });
      return { user };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    const token = signAccessToken(result.user);
    return res.json({ token, user: sanitizeUser(result.user) });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', requireAuth, authRateLimiter, validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await updateState(s => {
      const user = s.users.find(u => u.id === req.user.id);
      if (!user) return { status: 404, error: 'User account not found.' };
      if (!verifyPassword(currentPassword, user.passwordHash)) {
        return { status: 401, error: 'Current password is incorrect.' };
      }
      user.passwordHash = hashPassword(newPassword);
      pushAudit(s, req.user, 'auth.password_change', 'user', user.id, { role: user.role });
      return { ok: true };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password/request', authRateLimiter, validateBody(forgotRequestSchema), async (req, res, next) => {
  try {
    const normalizedEmail = req.body.email.toLowerCase();
    const state = await readState();
    const user = state.users.find(
      u => u.email.toLowerCase() === normalizedEmail && u.isActive !== false,
    );
    const emailConfigured = hasEmailOtpProvider();
    if (!user) {
      return res.json({
        ok: true,
        expiresInMinutes: 10,
        delivery: emailConfigured && !env.allowDemoSwitch ? 'email' : env.allowDemoSwitch ? 'test-code' : 'admin-assisted',
        message: emailConfigured
          ? 'If that email exists in BUKTRAMCO, a 6-digit password reset code has been sent.'
          : 'If that email exists in BUKTRAMCO, your recovery request has been logged for Administrator review.',
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    await cacheSet(
      otpCacheKey('reset', normalizedEmail),
      {
        codeHash: hashResetCode(code),
        userId: user.id,
        attempts: 0,
      },
      RESET_TTL_SEC,
    );
    await updateState(s => {
      pushAudit(s, user, 'auth.password_reset_requested', 'user', user.id, { email: user.email });
    });

    if (emailConfigured && !env.allowDemoSwitch) {
      await sendVerificationCode({
        email: user.email,
        code,
        purpose: 'password_reset',
        fullName: user.fullName,
      });
      return res.json({
        ok: true,
        expiresInMinutes: 10,
        delivery: 'email',
        message: 'A 6-digit verification code has been emailed to your registered address (expires in 10 minutes).',
      });
    }

    return res.json({
      ok: true,
      expiresInMinutes: 10,
      ...(env.allowDemoSwitch ? { resetCode: code, delivery: 'test-code' } : { delivery: 'admin-assisted' }),
      message: env.allowDemoSwitch
        ? '6-digit verification code generated for automated verification (expires in 10 minutes).'
        : 'Password recovery request logged. Contact your BUKTRAMCO System Administrator to verify or reset your credentials.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password/reset', authRateLimiter, validateBody(forgotResetSchema), async (req, res, next) => {
  try {
    const normalizedEmail = req.body.email.toLowerCase();
    const { code, newPassword } = req.body;
    const key = otpCacheKey('reset', normalizedEmail);
    const entry = await cacheGet(key);
    if (!entry) {
      return res.status(400).json({ error: 'Reset code is invalid or has expired. Request a new code.' });
    }
    if ((entry.attempts || 0) >= MAX_OTP_ATTEMPTS) {
      await cacheDel(key);
      return res.status(429).json({ error: 'Too many invalid reset code attempts. Request a new code.' });
    }
    const candidateHash = Buffer.from(hashResetCode(code), 'hex');
    const storedHash = Buffer.from(entry.codeHash, 'hex');
    if (candidateHash.length !== storedHash.length || !crypto.timingSafeEqual(candidateHash, storedHash)) {
      await cacheSet(key, { ...entry, attempts: (entry.attempts || 0) + 1 }, RESET_TTL_SEC);
      return res.status(400).json({ error: 'Incorrect 6-digit verification code.' });
    }

    const result = await updateState(s => {
      const user = s.users.find(u => u.id === entry.userId && u.isActive !== false);
      if (!user) return { status: 404, error: 'Account is no longer active.' };
      user.passwordHash = hashPassword(newPassword);
      pushAudit(s, user, 'auth.password_reset_completed', 'user', user.id, { email: user.email });
      return { ok: true };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });

    await cacheDel(key);
    return res.json({ ok: true, message: 'Password reset complete. You can now sign in with your new password.' });
  } catch (err) {
    next(err);
  }
});

router.get('/saved-places', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    const places = (state.savedPlaces || []).filter(p => p.userId === req.user.id);
    res.json({ savedPlaces: places });
  } catch (err) {
    next(err);
  }
});

router.post('/saved-places', requireAuth, validateBody(savedPlaceSchema), async (req, res, next) => {
  try {
    const { label, address } = req.body;
    const result = await updateState(s => {
      if (!s.savedPlaces) s.savedPlaces = [];
      const existing = s.savedPlaces.find(
        p => p.userId === req.user.id && p.label.toLowerCase() === label.toLowerCase(),
      );
      if (existing) {
        existing.address = address;
        return { savedPlace: existing };
      }
      const place = {
        id: `PLC-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        userId: req.user.id,
        label,
        address,
      };
      s.savedPlaces.unshift(place);
      return { savedPlace: place };
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/saved-places/:id', requireAuth, async (req, res, next) => {
  try {
    await updateState(s => {
      s.savedPlaces = (s.savedPlaces || []).filter(
        p => !(p.id === req.params.id && p.userId === req.user.id),
      );
    });
    await removeOptionalSavedPlace(req.user.id, req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
