import { Router } from 'express';
import { env } from '../config/env.js';
import { ROLE_PERMISSIONS } from '../config/permissions.js';
import { hashPassword, verifyPassword } from '../data/seedState.js';
import { requireAuth, sanitizeUser, signAuthToken } from '../middleware/auth.js';
import { pushAudit, readState, updateState } from '../services/store.js';

const router = Router();

router.get('/demo-accounts', async (_req, res, next) => {
  try {
    const state = await readState();
    const accounts = state.users.map(u => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      driverId: u.driverId || null,
      organizationId: u.organizationId,
    }));
    res.json({ allowDemoSwitch: env.allowDemoSwitch, accounts });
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
    if (!user || !verifyPassword(password, user.passwordHash)) {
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

router.post('/register', async (req, res, next) => {
  try {
    const { fullName, email, password, phone, ra10173Consent } = req.body || {};
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'Full name, email, and password are required.' });
    }
    if (!ra10173Consent) {
      return res.status(400).json({ error: 'RA 10173 privacy consent is required to create a passenger account.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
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
      user = state.users.find(u => u.role === role);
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

export default router;
