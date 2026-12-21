import crypto from 'node:crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import { ROLE_PERMISSIONS } from '../config/permissions.js';
import { hashPassword, verifyPassword } from '../data/seedState.js';
import { requireAuth, sanitizeUser, signAuthToken } from '../middleware/auth.js';
import { getIntegrationStatus, hasEmailOtpProvider, hasOtpProvider, sendVerificationCode } from '../services/otpDelivery.js';
import {
  cleanText,
  decryptSensitiveValue,
  encryptSensitiveValue,
  findProhibitedPaymentSecrets,
  validateAndNormalizePayment,
} from '../services/paymentCrypto.js';
import { pushAudit, readState, removeOptionalSavedCard, removeOptionalSavedPlace, updateState } from '../services/store.js';

function presentSavedCard(c) {
  if (!c) return c;
  return {
    id: c.id,
    userId: c.userId,
    cardType: c.cardType,
    cardBrand: c.cardBrand,
    cardLast4: c.cardLast4,
    cardholderName: decryptSensitiveValue(c.cardholderNameEnc) ?? c.cardholderName ?? null,
    cardExpiry: decryptSensitiveValue(c.cardExpiryEnc) ?? c.cardExpiry ?? null,
    gcashPhoneMasked: decryptSensitiveValue(c.gcashPhoneEnc) ?? c.gcashPhoneMasked ?? null,
    label: c.label,
    isDefault: Boolean(c.isDefault),
  };
}

const router = Router();
const passwordResets = new Map();
const registrationOtps = new Map();
const RESET_TTL_MS = 10 * 60 * 1000;

function hashResetCode(code) {
  return crypto.createHash('sha256').update(String(code).trim()).digest('hex');
}

router.get('/demo-accounts', async (_req, res, next) => {
  try {
    const state = await readState();
    const accounts = !env.allowDemoSwitch ? [] : state.users.map(u => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      driverId: u.driverId || null,
      organizationId: u.organizationId,
    }));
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

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const state = await readState();
    const user = state.users.find(u => u.email.toLowerCase() === String(email).trim().toLowerCase() && u.isActive !== false);
    if (!user || (env.nodeEnv === 'production' && user.passwordHash?.startsWith('demo:')) || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    await updateState(s => {
      pushAudit(s, user, 'auth.login', 'user', user.id, { email: user.email, role: user.role });
    });
    const token = signAuthToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
      permissions: ROLE_PERMISSIONS[user.role] || [],
    });
  } catch (err) {
    next(err);
  }
});

router.post('/register/request-otp', async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    if (!normalizedEmail) {
      return res.status(400).json({ error: 'Email address is required for verification.' });
    }
    if (env.requireRegistrationOtp && !hasOtpProvider() && !env.isTestRun) return res.status(503).json({ error: 'Registration verification is unavailable.' });
    if (!hasOtpProvider() && !env.isTestRun) {
      return res.json({
        ok: true,
        otpProviderConfigured: false,
        otpRequired: false,
        message: 'Direct registration is active (configure SEMAPHORE_API_KEY or RESEND_API_KEY in environment to enforce SMS/Email OTP).',
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    registrationOtps.set(normalizedEmail, {
      codeHash: hashResetCode(code),
      expiresAt: Date.now() + RESET_TTL_MS,
    });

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

router.post('/register', async (req, res, next) => {
  try {
    const { fullName, email, password, phone, ra10173Consent, otpCode } = req.body || {};
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'Full name, email, and password are required.' });
    }
    if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.length > 80 ||
        typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Enter a valid full name and email address.' });
    }
    if (typeof phone !== 'string' || !/^(?:09|\+?639)\d{9}$/.test(phone.replace(/[ -]/g, ''))) {
      return res.status(400).json({ error: 'Enter a Philippine mobile number starting with 09 or +639.' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Use a password between 8 and 128 characters.' });
    }
    if (ra10173Consent !== true) {
      return res.status(400).json({ error: 'RA 10173 privacy consent is required to create a passenger account.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const pendingOtp = registrationOtps.get(normalizedEmail);
    if (env.requireRegistrationOtp && !hasOtpProvider() && !env.isTestRun) return res.status(503).json({ error: 'Registration verification is unavailable.' });
    const mustVerifyOtp = Boolean(pendingOtp) || env.requireRegistrationOtp;
    if (mustVerifyOtp) {
      if (!pendingOtp || pendingOtp.expiresAt <= Date.now()) {
        registrationOtps.delete(normalizedEmail);
        return res.status(400).json({ error: 'OTP expired or not requested. Click Send OTP first.' });
      }
      const candidateHash = Buffer.from(hashResetCode(otpCode || ''), 'hex');
      const storedHash = Buffer.from(pendingOtp.codeHash, 'hex');
      if (candidateHash.length !== storedHash.length || !crypto.timingSafeEqual(candidateHash, storedHash)) {
        pendingOtp.failures = (pendingOtp.failures || 0) + 1;
        if (pendingOtp.failures >= 5) registrationOtps.delete(normalizedEmail);
        return res.status(400).json({ error: 'Invalid 6-digit registration OTP code.' });
      }
      registrationOtps.delete(normalizedEmail);
    }
    const created = await updateState(s => {
      if (s.users.some(u => u.email.toLowerCase() === normalizedEmail)) {
        return { conflict: true };
      }
      const digits = String(phone || '0000').replace(/\D/g, '').slice(-4) || '0000';
      const user = {
        id: `USR-PAX-${Date.now().toString(36).toUpperCase()}`,
        organizationId: 'ORG-001',
        fullName: String(fullName).trim(),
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
    const token = signAuthToken(created.user);
    return res.status(201).json({
      token,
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
    const token = signAuthToken(user);
    return res.json({
      token,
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
    if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.length > 80) {
      return res.status(400).json({ error: 'Enter a name between 2 and 80 characters.' });
    }
    if (phone && (typeof phone !== 'string' || !/^(?:09|\+?639)\d{9}$/.test(phone.replace(/[ -]/g, '')))) {
      return res.status(400).json({ error: 'Enter a Philippine mobile number starting with 09 or +639.' });
    }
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
    const token = signAuthToken(result.user);
    return res.json({ token, user: sanitizeUser(result.user) });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
    }
    const result = await updateState(s => {
      const user = s.users.find(u => u.id === req.user.id);
      if (!user) return { status: 404, error: 'User account not found.' };
      if (!verifyPassword(currentPassword, user.passwordHash)) {
        return { status: 401, error: 'Current password is incorrect.' };
      }
      user.passwordHash = hashPassword(String(newPassword));
      pushAudit(s, req.user, 'auth.password_change', 'user', user.id, { role: user.role });
      return { token: signAuthToken(user) };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json({ ok: true, token: result.token, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password/request', async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      return res.status(400).json({ error: 'Registered email address is required.' });
    }
    const now = Date.now();
    for (const [key, entry] of passwordResets.entries()) {
      if (entry.expiresAt <= now) passwordResets.delete(key);
    }

    const state = await readState();
    const user = state.users.find(
      u => u.email.toLowerCase() === normalizedEmail && u.isActive !== false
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
    passwordResets.set(normalizedEmail, {
      codeHash: hashResetCode(code),
      expiresAt: now + RESET_TTL_MS,
      userId: user.id,
    });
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

router.post('/forgot-password/reset', async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    if (!normalizedEmail || !code || !newPassword) {
      return res.status(400).json({ error: 'Email, 6-digit reset code, and new password are required.' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
    }

    const entry = passwordResets.get(normalizedEmail);
    if (!entry || entry.expiresAt <= Date.now()) {
      passwordResets.delete(normalizedEmail);
      return res.status(400).json({ error: 'Reset code is invalid or has expired. Request a new code.' });
    }
    const candidateHash = Buffer.from(hashResetCode(code), 'hex');
    const storedHash = Buffer.from(entry.codeHash, 'hex');
    if (candidateHash.length !== storedHash.length || !crypto.timingSafeEqual(candidateHash, storedHash)) {
      entry.failures = (entry.failures || 0) + 1;
      if (entry.failures >= 5) passwordResets.delete(normalizedEmail);
      return res.status(400).json({ error: 'Incorrect 6-digit verification code.' });
    }

    passwordResets.delete(normalizedEmail);
    const result = await updateState(s => {
      const user = s.users.find(u => u.id === entry.userId && u.isActive !== false);
      if (!user) return { status: 404, error: 'Account is no longer active.' };
      user.passwordHash = hashPassword(newPassword);
      pushAudit(s, user, 'auth.password_reset_completed', 'user', user.id, { email: user.email });
      return { ok: true };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });

    return res.json({ ok: true, message: 'Password reset complete. You can now sign in with your new password.' });
  } catch (err) {
    next(err);
  }
});

router.use(['/saved-places', '/saved-cards'], requireAuth, (req, res, next) => {
  if (req.user.role !== 'passenger') return res.status(403).json({ error: 'Passenger account required.' });
  next();
});

router.get('/saved-places', async (req, res, next) => {
  try {
    const state = await readState();
    const places = (state.savedPlaces || []).filter(p => p.userId === req.user.id);
    res.json({ savedPlaces: places });
  } catch (err) {
    next(err);
  }
});

router.post('/saved-places', async (req, res, next) => {
  try {
    const { label, address } = req.body || {};
    if (!label?.trim() || !address?.trim()) {
      return res.status(400).json({ error: 'Place label and address are required.' });
    }
    const result = await updateState(s => {
      if (!s.savedPlaces) s.savedPlaces = [];
      const existing = s.savedPlaces.find(
        p => p.userId === req.user.id && p.label.toLowerCase() === label.trim().toLowerCase(),
      );
      if (existing) {
        existing.address = address.trim();
        return { savedPlace: existing };
      }
      const place = {
        id: `PLC-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        userId: req.user.id,
        label: label.trim(),
        address: address.trim(),
      };
      s.savedPlaces.unshift(place);
      return { savedPlace: place };
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/saved-places/:id', async (req, res, next) => {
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

router.get('/saved-cards', async (req, res, next) => {
  try {
    const state = await readState();
    const cards = (state.savedCards || [])
      .filter(c => c.userId === req.user.id)
      .map(presentSavedCard);
    res.json({ savedCards: cards });
  } catch (err) {
    next(err);
  }
});

router.post('/saved-cards', async (req, res, next) => {
  try {
    const prohibitedError = findProhibitedPaymentSecrets(req.body);
    if (prohibitedError) {
      return res.status(400).json({ error: prohibitedError });
    }
    const {
      cardType = 'Credit Card',
      cardBrand = 'Visa',
      cardLast4 = '',
      cardholderName = '',
      cardExpiry = '',
      gcashNumber = '',
      accountName = '',
      label = '',
      isDefault = false,
    } = req.body || {};

    if (!['Debit Card', 'Credit Card', 'GCash'].includes(cardType)) {
      return res.status(400).json({ error: 'Payment type must be Debit Card, Credit Card, or GCash.' });
    }

    const isGcash = cardType === 'GCash';
    const rawDigits = String(isGcash ? (gcashNumber || cardLast4) : cardLast4).replace(/\D/g, '');
    const normalized = validateAndNormalizePayment({
      payment: cardType,
      cardBrand,
      cardLast4: isGcash ? rawDigits.slice(-4) : cardLast4,
      cardholderName: isGcash ? (accountName || cardholderName) : cardholderName,
      cardExpiry: isGcash ? null : cardExpiry,
      gcashNumber: isGcash ? gcashNumber : null,
      gcashAccountName: isGcash ? (accountName || cardholderName) : null,
      requireStrictDetails: false,
    });
    if (normalized.error) {
      return res.status(400).json({ error: normalized.error });
    }
    if (!normalized.cardLast4 || normalized.cardLast4.length !== 4) {
      return res.status(400).json({
        error: isGcash
          ? 'Please enter a valid registered GCash mobile number.'
          : 'Enter only the last four digits of your card.',
      });
    }

    const cleanBrand = normalized.cardBrand;
    const digits = normalized.cardLast4;
    const holder = normalized.cardholderName;
    const exp = normalized.cardExpiry;
    const maskedGcash = normalized.gcashPhoneMasked;
    const safeLabel = cleanText(label || '', 60);

    const result = await updateState(s => {
      if (!s.savedCards) s.savedCards = [];
      const userCards = s.savedCards.filter(c => c.userId === req.user.id);
      if (isDefault) {
        userCards.forEach(c => { c.isDefault = false; });
      }
      const existing = userCards.find(
        c => c.cardType === cardType && c.cardBrand.toLowerCase() === cleanBrand.toLowerCase() && c.cardLast4 === digits,
      );
      if (existing) {
        if (safeLabel) existing.label = safeLabel;
        if (holder) existing.cardholderNameEnc = encryptSensitiveValue(holder);
        if (exp) existing.cardExpiryEnc = encryptSensitiveValue(exp);
        if (maskedGcash) existing.gcashPhoneEnc = encryptSensitiveValue(maskedGcash);
        existing.isDefault = Boolean(isDefault || existing.isDefault);
        return { savedCard: presentSavedCard(existing) };
      }
      const defaultLabel = isGcash
        ? `GCash ${maskedGcash}${holder ? ` (${holder})` : ''}`
        : `${cleanBrand} •••• ${digits}${exp ? ` · ${exp}` : ''}`;
      const savedCard = {
        id: `CRD-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        userId: req.user.id,
        cardType,
        cardBrand: cleanBrand,
        cardLast4: digits,
        cardholderNameEnc: encryptSensitiveValue(holder),
        cardExpiryEnc: encryptSensitiveValue(exp),
        gcashPhoneEnc: encryptSensitiveValue(maskedGcash),
        label: safeLabel || defaultLabel,
        isDefault: Boolean(isDefault || userCards.length === 0),
      };
      s.savedCards.unshift(savedCard);
      pushAudit(s, req.user, 'auth.saved_payment_added', 'payment', savedCard.id, {
        cardType,
        cardBrand: cleanBrand,
        cardLast4: digits,
      });
      return { savedCard: presentSavedCard(savedCard) };
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/saved-cards/:id', async (req, res, next) => {
  try {
    await updateState(s => {
      s.savedCards = (s.savedCards || []).filter(
        c => !(c.id === req.params.id && c.userId === req.user.id),
      );
    });
    await removeOptionalSavedCard(req.user.id, req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
