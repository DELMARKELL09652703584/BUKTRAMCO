import { Router } from 'express';
import { env } from '../config/env.js';
import { canCreateRole, ROLE_META, ROLE_PERMISSIONS, roleHasPermission } from '../config/permissions.js';
import { isSupabaseConfigured } from '../config/supabase.js';
import { hashPassword } from '../data/seedState.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import {
  clearSupabaseAuditLogs, exportBackupSnapshot, pushAudit, pushNotification, readState, removeUserRow, resetLocalDemoState, restoreBackupSnapshot, updateState,
} from '../services/store.js';
import { broadcastEvent } from '../services/wsHub.js';

const router = Router();

router.get('/service-areas', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    res.json({ serviceAreas: state.serviceAreas.filter(a => a.organizationId === req.user.organizationId) });
  } catch (err) {
    next(err);
  }
});

router.patch('/service-areas/:id', requireAuth, requirePermission('service_areas.manage.own'), async (req, res, next) => {
  try {
    const { authorityStatus, ltfrbConfirmed, baseFarePhp, perKmPhp, minFarePhp, authorityNote } = req.body || {};
    const result = await updateState(s => {
      const area = s.serviceAreas.find(a => a.id === req.params.id && a.organizationId === req.user.organizationId);
      if (!area) return { status: 404, error: 'Service area not found.' };
      if (authorityStatus) area.authorityStatus = authorityStatus;
      if (ltfrbConfirmed !== undefined) area.ltfrbConfirmed = Boolean(ltfrbConfirmed);
      if (baseFarePhp !== undefined) area.baseFarePhp = Math.max(20, Math.round(Number(baseFarePhp)));
      if (perKmPhp !== undefined) area.perKmPhp = Math.max(5, Math.round(Number(perKmPhp)));
      if (minFarePhp !== undefined) area.minFarePhp = Math.max(30, Math.round(Number(minFarePhp)));
      if (authorityNote !== undefined) area.authorityNote = String(authorityNote).trim();
      pushAudit(s, req.user, 'service_area.update', 'service_area', area.id, { authorityStatus: area.authorityStatus, baseFarePhp: area.baseFarePhp, perKmPhp: area.perKmPhp });
      return { serviceArea: area };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Fare & Discount Policies Management
router.get('/discounts', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    res.json({ discountPolicies: (state.discountPolicies || []).filter(d => d.organizationId === req.user.organizationId) });
  } catch (err) {
    next(err);
  }
});

router.post('/discounts', requireAuth, requirePermission('service_areas.manage.own'), async (req, res, next) => {
  try {
    const { name, discountPct = 20, requiresIdCheck = true } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ error: 'Discount policy name is required.' });
    const result = await updateState(s => {
      if (!s.discountPolicies) s.discountPolicies = [];
      const id = `DISC-${Date.now().toString(36).toUpperCase().slice(-4)}`;
      const policy = {
        id,
        organizationId: req.user.organizationId,
        name: name.trim(),
        discountPct: Math.max(0, Math.min(100, Math.round(Number(discountPct)))),
        requiresIdCheck: Boolean(requiresIdCheck),
        isActive: true,
      };
      s.discountPolicies.push(policy);
      pushAudit(s, req.user, 'discount_policy.create', 'discount_policy', id, policy);
      return { discountPolicy: policy };
    });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/discounts/:id', requireAuth, requirePermission('service_areas.manage.own'), async (req, res, next) => {
  try {
    const { discountPct, isActive, requiresIdCheck } = req.body || {};
    const result = await updateState(s => {
      const policy = (s.discountPolicies || []).find(d => d.id === req.params.id);
      if (!policy) return { status: 404, error: 'Discount policy not found.' };
      if (discountPct !== undefined) policy.discountPct = Math.max(0, Math.min(100, Math.round(Number(discountPct))));
      if (isActive !== undefined) policy.isActive = Boolean(isActive);
      if (requiresIdCheck !== undefined) policy.requiresIdCheck = Boolean(requiresIdCheck);
      pushAudit(s, req.user, 'discount_policy.update', 'discount_policy', policy.id, policy);
      return { discountPolicy: policy };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// User & Personnel Account Management (Page 4 Creation Hierarchy)
router.get('/users', requireAuth, async (req, res, next) => {
  try {
    const canManageUsers = roleHasPermission(req.user.role, 'platform.users.manage');
    const canManageDrivers = roleHasPermission(req.user.role, 'drivers.manage.own');
    const canAssistPassengers = roleHasPermission(req.user.role, 'users.passenger.assist');
    if (!canManageUsers && !canManageDrivers && !canAssistPassengers) {
      return res.status(403).json({ error: 'Not authorized to list user accounts.' });
    }
    const state = await readState();
    let list = req.user.role === 'super_admin'
      ? state.users
      : state.users.filter(u => u.organizationId === req.user.organizationId);
    if (!canManageUsers) {
      if (canManageDrivers) {
        list = list.filter(u => u.role === 'driver');
      } else if (canAssistPassengers) {
        list = list.filter(u => u.role === 'passenger');
      }
    }
    res.json({ users: list.map(({ passwordHash: _p, ...safe }) => safe) });
  } catch (err) {
    next(err);
  }
});

router.post('/users', requireAuth, async (req, res, next) => {
  try {
    const { fullName, email, role = 'dispatch', phone = '+63 917 *** 0000', password = 'buktramco2026', driverId = null, organizationId } = req.body || {};
    if (!fullName?.trim() || !email?.trim()) {
      return res.status(400).json({ error: 'Full name and email are required.' });
    }
    if (!ROLE_PERMISSIONS[role]) {
      return res.status(400).json({ error: 'Invalid role specified.' });
    }
    if (!canCreateRole(req.user.role, role)) {
      const actorLabel = ROLE_META[req.user.role]?.label || req.user.role;
      const targetLabel = ROLE_META[role]?.label || role;
      return res.status(403).json({
        error: `${actorLabel} is not authorized to create '${targetLabel}' accounts under the BUKTRAMCO hierarchy.`,
      });
    }

    const result = await updateState(s => {
      const normalized = email.trim().toLowerCase();
      if (s.users.some(u => u.email.toLowerCase() === normalized)) {
        return { status: 409, error: 'Email already exists.' };
      }
      const digits = String(phone).replace(/\D/g, '').slice(-4) || '0000';
      const user = {
        id: `USR-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        organizationId: organizationId || req.user.organizationId,
        fullName: fullName.trim(),
        email: normalized,
        phoneMasked: phone.includes('*') ? phone : `+63 917 *** ${digits}`,
        role,
        driverId: role === 'driver' ? driverId : null,
        passwordHash: hashPassword(password),
        ra10173ConsentAt: new Date().toISOString(),
        isActive: true,
      };
      s.users.push(user);
      pushAudit(s, req.user, 'user.create', 'user', user.id, { role: user.role, email: user.email });
      const { passwordHash: _p, ...safe } = user;
      return { user: safe };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

function validateUserTargetAccess(actor, target, { canManageUsers, canManageDrivers, canAssistPassengers }) {
  if (!target) return { status: 404, error: 'User not found.' };
  if (actor.role !== 'super_admin' && target.organizationId !== actor.organizationId) {
    return { status: 403, error: 'Cannot modify accounts from another organization.' };
  }
  if (target.role === 'super_admin' && actor.role !== 'super_admin') {
    return { status: 403, error: 'Cannot modify Super Admin accounts.' };
  }
  if (!canManageUsers) {
    if (canManageDrivers && target.role !== 'driver') {
      return { status: 403, error: 'Operations Manager can only update Driver accounts.' };
    }
    if (!canManageDrivers && canAssistPassengers && target.role !== 'passenger') {
      return { status: 403, error: 'Customer Support can only assist Passenger accounts.' };
    }
  }
  return null;
}

router.patch('/users/:id', requireAuth, async (req, res, next) => {
  try {
    const canManageUsers = roleHasPermission(req.user.role, 'platform.users.manage');
    const canManageDrivers = roleHasPermission(req.user.role, 'drivers.manage.own');
    const canAssistPassengers = roleHasPermission(req.user.role, 'users.passenger.assist');
    if (!canManageUsers && !canManageDrivers && !canAssistPassengers) {
      return res.status(403).json({ error: 'Not authorized to update users.' });
    }
    const { role, isActive, fullName, password } = req.body || {};
    if (password !== undefined && String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const result = await updateState(s => {
      const user = s.users.find(u => u.id === req.params.id);
      const accessErr = validateUserTargetAccess(req.user, user, { canManageUsers, canManageDrivers, canAssistPassengers });
      if (accessErr) return accessErr;
      if (role && role !== user.role) {
        if (!ROLE_PERMISSIONS[role] || !canCreateRole(req.user.role, role)) {
          return { status: 403, error: `Role '${req.user.role}' cannot reassign accounts to '${role}'.` };
        }
        user.role = role;
      }
      if (isActive !== undefined) user.isActive = Boolean(isActive);
      if (fullName?.trim()) user.fullName = fullName.trim();
      if (password !== undefined) {
        if (!canManageUsers && !(canManageDrivers && user.role === 'driver')) {
          return { status: 403, error: 'Not authorized to reset this user password.' };
        }
        user.passwordHash = hashPassword(String(password));
      }
      pushAudit(s, req.user, 'user.update', 'user', user.id, { role: user.role, isActive: user.isActive, passwordReset: Boolean(password) });
      const { passwordHash: _p, ...safe } = user;
      return { user: safe };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', requireAuth, async (req, res, next) => {
  try {
    const canManageUsers = roleHasPermission(req.user.role, 'platform.users.manage');
    const canManageDrivers = roleHasPermission(req.user.role, 'drivers.manage.own');
    if (!canManageUsers && !canManageDrivers) {
      return res.status(403).json({ error: 'Not authorized to delete user accounts.' });
    }
    if (req.user.id === req.params.id) {
      return res.status(400).json({ error: 'You cannot delete your own active session account.' });
    }
    const result = await updateState(s => {
      const idx = s.users.findIndex(u => u.id === req.params.id);
      const user = idx >= 0 ? s.users[idx] : null;
      const accessErr = validateUserTargetAccess(req.user, user, { canManageUsers, canManageDrivers, canAssistPassengers: false });
      if (accessErr) return accessErr;
      s.users.splice(idx, 1);
      pushAudit(s, req.user, 'user.delete', 'user', user.id, { email: user.email, role: user.role });
      return { deletedUserId: user.id };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    await removeUserRow(result.deletedUserId);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/audit-logs', requireAuth, requirePermission('system.config.manage'), async (req, res, next) => {
  try {
    if (!env.allowAuditLogClear) {
      return res.status(403).json({
        error: 'Audit logs are strictly append-only and cannot be deleted in production (RA 10173 compliance).',
      });
    }
    await updateState(s => {
      s.auditLogs = [];
    });
    await clearSupabaseAuditLogs();
    return res.json({ cleared: true });
  } catch (err) {
    next(err);
  }
});

const SUPER_ADMIN_ONLY_PERMISSIONS = new Set([
  'organizations.manage.all',
  'system.monitor.read',
]);

const SUPER_ADMIN_FORBIDDEN_FINANCIAL_PERMS = new Set([
  'payments.reconcile.own',
  'remittances.verify.own',
]);

function buildEffectiveRolePermissions(state) {
  const effective = {};
  for (const [k, perms] of Object.entries(ROLE_PERMISSIONS)) {
    effective[k] = [...perms];
  }
  const overrides = state.rolePermissionOverrides || {};
  for (const [k, perms] of Object.entries(overrides)) {
    if (Array.isArray(perms)) effective[k] = [...perms];
  }
  for (const custom of state.customRoles || []) {
    if (custom?.key) effective[custom.key] = [...(custom.permissions || [])];
  }
  return effective;
}

// Role & Permission Inspection (built-in + Cooperative Admin custom roles & overrides)
router.get('/roles', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    const customRoles = (state.customRoles || []).filter(
      r => !r.organizationId || r.organizationId === req.user.organizationId,
    );
    res.json({
      rolePermissions: buildEffectiveRolePermissions(state),
      roleMeta: ROLE_META,
      customRoles,
    });
  } catch (err) {
    next(err);
  }
});

// Create Custom Role (Cooperative Admin & Super Admin)
router.post('/roles', requireAuth, requirePermission('system.config.manage'), async (req, res, next) => {
  try {
    const { label, code, classification = 'Custom cooperative role', platform = 'Web', permissions = [] } = req.body || {};
    const cleanLabel = String(label || '').trim();
    if (cleanLabel.length < 2 || cleanLabel.length > 60) {
      return res.status(400).json({ error: 'Role name must be between 2 and 60 characters.' });
    }
    const slug = cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    if (!slug || ROLE_META[slug]) {
      return res.status(409).json({ error: 'Role key conflicts with a built-in role. Choose a distinct role name.' });
    }

    const cleanCode = String(code || cleanLabel.slice(0, 2)).trim().toUpperCase().slice(0, 4) || 'CR';
    const cleanPerms = [...new Set(
      (Array.isArray(permissions) ? permissions : [])
        .map(p => String(p || '').trim())
        .filter(Boolean)
        .filter(p => !(req.user.role !== 'super_admin' && SUPER_ADMIN_ONLY_PERMISSIONS.has(p))),
    )];

    const result = await updateState(s => {
      if (!s.customRoles) s.customRoles = [];
      if (s.customRoles.some(r => r.key === slug && r.organizationId === req.user.organizationId)) {
        return { status: 409, error: `Custom role '${cleanLabel}' already exists.` };
      }
      const created = {
        id: `ROLE-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        key: slug,
        code: cleanCode,
        label: cleanLabel,
        classification: String(classification || 'Custom cooperative role').trim(),
        platform: 'Web',
        organizationId: req.user.organizationId,
        permissions: cleanPerms,
        createdBy: req.user.fullName,
        createdAt: new Date().toISOString(),
      };
      s.customRoles.push(created);
      pushAudit(s, req.user, 'rbac.role_created', 'role', created.key, {
        label: created.label,
        permissionsCount: created.permissions.length,
      });
      return { role: created };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// Grant / Revoke Granular Permissions (and update label/description on custom roles)
router.patch('/roles/:roleKey/permissions', requireAuth, requirePermission('system.config.manage'), async (req, res, next) => {
  try {
    const roleKey = String(req.params.roleKey || '').trim().toLowerCase();
    const { permissions, label, classification } = req.body || {};
    if (!Array.isArray(permissions)) {
      return res.status(400).json({ error: 'permissions must be an array of permission strings.' });
    }
    if (roleKey === 'driver' || roleKey === 'passenger' || roleKey === 'cooperative_admin') {
      return res.status(403).json({
        error: 'Cooperative Admin, Driver, and Passenger have fixed permissions and cannot be modified here.',
      });
    }
    if (roleKey === 'super_admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only Super Admin can modify Super Admin permissions.' });
    }

    const sanitizedPerms = [...new Set(
      permissions
        .map(p => String(p || '').trim())
        .filter(Boolean)
        .filter(p => !(req.user.role !== 'super_admin' && SUPER_ADMIN_ONLY_PERMISSIONS.has(p)))
        .filter(p => !(roleKey === 'super_admin' && SUPER_ADMIN_FORBIDDEN_FINANCIAL_PERMS.has(p))),
    )];

    const result = await updateState(s => {
      const custom = (s.customRoles || []).find(
        r => r.key === roleKey && r.organizationId === req.user.organizationId,
      );
      if (custom) {
        if (typeof label === 'string' && label.trim().length >= 2) {
          custom.label = label.trim().slice(0, 60);
        }
        if (typeof classification === 'string') {
          custom.classification = classification.trim().slice(0, 200);
        }
        custom.permissions = sanitizedPerms;
        custom.updatedAt = new Date().toISOString();
      } else if (ROLE_PERMISSIONS[roleKey]) {
        if (!s.rolePermissionOverrides) s.rolePermissionOverrides = {};
        s.rolePermissionOverrides[roleKey] = sanitizedPerms;
      } else {
        return { status: 404, error: `Role '${roleKey}' not found.` };
      }
      pushAudit(s, req.user, 'rbac.permissions_updated', 'role', roleKey, {
        permissionsCount: sanitizedPerms.length,
      });
      return { roleKey, permissions: sanitizedPerms };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Delete Custom Role (built-in 10 core roles are protected)
router.delete('/roles/:roleKey', requireAuth, requirePermission('system.config.manage'), async (req, res, next) => {
  try {
    const roleKey = String(req.params.roleKey || '').trim().toLowerCase();
    if (ROLE_META[roleKey]) {
      return res.status(400).json({ error: 'Built-in core BUKTRAMCO roles cannot be deleted.' });
    }
    const result = await updateState(s => {
      const prevLen = (s.customRoles || []).length;
      s.customRoles = (s.customRoles || []).filter(
        r => !(r.key === roleKey && r.organizationId === req.user.organizationId),
      );
      if (s.customRoles.length === prevLen) {
        return { status: 404, error: `Custom role '${roleKey}' not found.` };
      }
      pushAudit(s, req.user, 'rbac.role_deleted', 'role', roleKey, {});
      return { deleted: true, roleKey };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/governance', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    res.json({ governance: state.governance });
  } catch (err) {
    next(err);
  }
});

router.patch('/governance', requireAuth, requirePermission('governance.manage.own'), async (req, res, next) => {
  try {
    const { phase2Provider, phase2Approved, ltfrbRegionXConfirmed, manualDispatchFallback, ra10173DpoContact } = req.body || {};
    const result = await updateState(s => {
      if (phase2Provider !== undefined) s.governance.phase2Provider = phase2Provider;
      if (phase2Approved !== undefined) s.governance.phase2Approved = Boolean(phase2Approved);
      if (ltfrbRegionXConfirmed !== undefined) s.governance.ltfrbRegionXConfirmed = Boolean(ltfrbRegionXConfirmed);
      if (manualDispatchFallback !== undefined) s.governance.manualDispatchFallback = Boolean(manualDispatchFallback);
      if (ra10173DpoContact !== undefined) s.governance.ra10173DpoContact = String(ra10173DpoContact).trim();
      s.governance.updatedAt = new Date().toISOString();
      pushAudit(s, req.user, 'governance.update', 'governance_settings', s.governance.organizationId, s.governance);
      return { governance: s.governance };
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Database Backup & Recovery (Strict System Configuration authority: Super Admin & Cooperative Admin)
router.get('/backup', requireAuth, requirePermission('system.config.manage'), async (req, res, next) => {
  try {
    const snapshot = await exportBackupSnapshot();
    await updateState(s => {
      pushAudit(s, req.user, 'system.backup_export', 'database', snapshot.checksumSha256, { exportedAt: snapshot.exportedAt });
    });
    res.json(snapshot);
  } catch (err) {
    next(err);
  }
});

router.post('/restore', requireAuth, requirePermission('system.config.manage'), async (req, res) => {
  try {
    const snapshot = req.body;
    const restored = await restoreBackupSnapshot(snapshot);
    await updateState(s => {
      pushAudit(s, req.user, 'system.backup_restore', 'database', snapshot.checksumSha256 || 'manual', {
        bookingsCount: restored.bookings.length,
        fleetCount: restored.fleet.length,
      });
    });
    broadcastEvent('system.restored', { bookingsCount: restored.bookings.length });
    res.json({ restored: true, bookingsCount: restored.bookings.length, fleetCount: restored.fleet.length });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/audit-logs', requireAuth, requirePermission('platform.audit.read'), async (req, res, next) => {
  try {
    const state = await readState();
    let logs = req.user.role === 'super_admin'
      ? state.auditLogs
      : state.auditLogs.filter(a => a.organizationId === req.user.organizationId);
    if (req.user.role === 'finance') {
      logs = logs.filter(a =>
        ['payment', 'remittance', 'governance_settings'].includes(a.entityType)
        || String(a.action).startsWith('payment.')
        || String(a.action).startsWith('remittance.'),
      );
    }
    res.json({ auditLogs: logs });
  } catch (err) {
    next(err);
  }
});

router.get('/organizations', requireAuth, requirePermission('organizations.read.all'), async (_req, res, next) => {
  try {
    const state = await readState();
    res.json({ organizations: state.organizations });
  } catch (err) {
    next(err);
  }
});

router.post('/organizations', requireAuth, requirePermission('organizations.manage.all'), async (req, res, next) => {
  try {
    const { name, region, units = 3, members = 10, status = 'Setup sample' } = req.body || {};
    if (!name?.trim() || !region?.trim()) {
      return res.status(400).json({ error: 'Organization name and region are required.' });
    }
    const result = await updateState(s => {
      const id = `ORG-${String(s.organizations.length + 1).padStart(3, '0')}`;
      const org = { id, name: name.trim(), region: region.trim(), units: Number(units) || 0, members: Number(members) || 0, status, scope: 'Tenant configured' };
      s.organizations.push(org);
      pushAudit(s, req.user, 'organization.create', 'organization', id, { name: org.name, region: org.region });
      return { organization: org };
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// Cooperative Announcements Broadcast (Cooperative Admin & Operations Manager)
router.post('/announcements', requireAuth, async (req, res, next) => {
  try {
    if (!['cooperative_admin', 'operations_manager', 'management'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only Cooperative Admin or Operations Manager can broadcast cooperative announcements.' });
    }
    const { title, message, targetRole = 'all', type = 'info' } = req.body || {};
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'Announcement title and message are required.' });
    }
    const safeTarget = ['all', 'driver', 'passenger', 'dispatch'].includes(targetRole) ? targetRole : 'all';
    const safeType = ['info', 'alert', 'success'].includes(type) ? type : 'info';
    const text = `[Announcement] ${title.trim()}: ${message.trim()}`;

    const result = await updateState(s => {
      const notif = pushNotification(s, safeType, text, req.user.organizationId, safeTarget);
      pushAudit(s, req.user, 'announcement.broadcast', 'notification', notif.id, {
        title: title.trim(),
        targetRole: safeTarget,
      });
      return { notification: notif };
    });

    broadcastEvent('announcement.created', {
      id: result.notification.id,
      title: title.trim(),
      message: message.trim(),
      targetRole: safeTarget,
    });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// Platform Software Subscription & Licensing (Super Admin)
router.patch('/licensing', requireAuth, requirePermission('system.config.manage'), async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only Super Admin can modify software licensing and subscription settings.' });
    }
    const { planName, status, licensedUnits, billingCycle, licenseKey, expiresAt } = req.body || {};
    const result = await updateState(s => {
      if (!s.licensing) s.licensing = { organizationId: 'ORG-001' };
      if (planName !== undefined) s.licensing.planName = String(planName).trim();
      if (status !== undefined) s.licensing.status = String(status).trim();
      if (licensedUnits !== undefined) s.licensing.licensedUnits = Math.max(1, Math.round(Number(licensedUnits || 1)));
      if (billingCycle !== undefined) s.licensing.billingCycle = String(billingCycle).trim();
      if (licenseKey !== undefined) s.licensing.licenseKey = String(licenseKey).trim();
      if (expiresAt !== undefined) s.licensing.expiresAt = String(expiresAt || '').trim();
      s.licensing.updatedBy = req.user.fullName;
      pushAudit(s, req.user, 'licensing.update', 'platform_license', s.licensing.organizationId, s.licensing);
      return { licensing: s.licensing };
    });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/reset-demo', requireAuth, async (_req, res, next) => {
  try {
    if (isSupabaseConfigured()) {
      return res.status(400).json({ error: 'Reset demo is disabled while connected directly to Supabase.' });
    }
    const seed = await resetLocalDemoState();
    broadcastEvent('system.restored', { bookingsCount: seed.bookings.length });
    res.json({ reset: true, bookingsCount: seed.bookings.length });
  } catch (err) {
    next(err);
  }
});

export default router;
