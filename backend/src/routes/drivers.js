import { Router } from 'express';
import { roleHasPermission } from '../config/permissions.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { pushAudit, readState, updateState } from '../services/store.js';
import { broadcastEvent } from '../services/wsHub.js';

const router = Router();

router.get('/', requireAuth, requirePermission('drivers.read.own'), async (req, res, next) => {
  try {
    const state = await readState();
    const drivers = state.drivers.filter(d => d.organizationId === req.user.organizationId);
    res.json({ drivers });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requirePermission('drivers.manage.own'), async (req, res, next) => {
  try {
    const { name, licenseNo, phone = '+63 917 *** 0000', unit = null } = req.body || {};
    if (!name?.trim() || !licenseNo?.trim()) {
      return res.status(400).json({ error: 'Driver name and license number are required.' });
    }
    const result = await updateState(s => {
      const id = `DRV-${String(s.drivers.length + 1).padStart(2, '0')}`;
      const digits = String(phone).replace(/\D/g, '').slice(-4) || '0000';
      const driver = {
        id,
        organizationId: req.user.organizationId,
        name: name.trim(),
        licenseNo: licenseNo.trim().toUpperCase(),
        phoneMasked: phone.includes('*') ? phone : `+63 917 *** ${digits}`,
        unit: unit || null,
        online: false,
        tripsToday: 0,
        earnings: 0,
        battery: 80,
        status: 'offline',
        rating: 5.0,
        shiftStartedAt: null,
      };
      if (unit) {
        const vehicle = s.fleet.find(v => v.id === unit);
        if (vehicle) {
          vehicle.driverId = id;
          vehicle.driver = driver.name;
        }
      }
      s.drivers.push(driver);
      pushAudit(s, req.user, 'driver.create', 'driver', id, { name: driver.name, unit });
      return { driver };
    });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requirePermission('drivers.manage.own'), async (req, res, next) => {
  try {
    const { name, licenseNo, unit } = req.body || {};
    const result = await updateState(s => {
      const driver = s.drivers.find(d => d.id === req.params.id && d.organizationId === req.user.organizationId);
      if (!driver) return { status: 404, error: 'Driver not found.' };
      if (name?.trim()) driver.name = name.trim();
      if (licenseNo?.trim()) driver.licenseNo = licenseNo.trim().toUpperCase();
      if (unit !== undefined) {
        driver.unit = unit || null;
        if (unit) {
          const vehicle = s.fleet.find(v => v.id === unit);
          if (vehicle) {
            vehicle.driverId = driver.id;
            vehicle.driver = driver.name;
          }
        }
      }
      pushAudit(s, req.user, 'driver.update', 'driver', driver.id, { name: driver.name, unit: driver.unit });
      return { driver };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/availability', requireAuth, async (req, res, next) => {
  try {
    const canSelf = roleHasPermission(req.user.role, 'shift.availability.update.own') && req.user.driverId === req.params.id;
    const canManage = roleHasPermission(req.user.role, 'drivers.manage.own');
    if (!canSelf && !canManage) {
      return res.status(403).json({ error: 'Not authorized to change this driver shift availability.' });
    }

    const { online } = req.body || {};
    const result = await updateState(s => {
      const driver = s.drivers.find(d => d.id === req.params.id && d.organizationId === req.user.organizationId);
      if (!driver) return { status: 404, error: 'Driver not found.' };
      driver.online = Boolean(online);
      driver.shiftStartedAt = driver.online ? (driver.shiftStartedAt || new Date().toISOString()) : null;
      const unit = s.fleet.find(v => v.id === driver.unit);
      if (unit && !unit.tripId && unit.status !== 'charging' && unit.status !== 'maintenance') {
        unit.status = driver.online
          ? (unit.battery <= (s.rangePolicy.lowBatteryThresholdPct || 25) ? 'low-battery' : 'available')
          : 'offline';
      }
      pushAudit(s, req.user, 'driver.availability', 'driver', driver.id, { online: driver.online });
      return { driver, unit };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('driver.availability', { driver: result.driver, unit: result.unit });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
