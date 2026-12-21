import { Router } from 'express';
import { roleHasPermission } from '../config/permissions.js';
import { hashPassword } from '../data/seedState.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { pushAudit, readState, updateState } from '../services/store.js';
import { broadcastEvent } from '../services/wsHub.js';

const router = Router();

function nextDriverId(drivers) {
  const maxNum = (drivers || []).reduce((max, d) => {
    const match = String(d.id || '').match(/^DRV-(\d+)$/i);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `DRV-${String(maxNum + 1).padStart(2, '0')}`;
}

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
    const {
      name, licenseNo, licenseExpiry = '', accreditationNo = '', accreditationExpiry = '',
      phone = '+63 917 *** 0000', unit = null, email, password,
      availableFrom = '05:00', availableUntil = '22:00',
    } = req.body || {};
    if (!name?.trim() || !licenseNo?.trim()) {
      return res.status(400).json({ error: 'Driver name and license number are required.' });
    }
    const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
    const safeFrom = timeRe.test(String(availableFrom || '')) ? String(availableFrom) : '05:00';
    const safeUntil = timeRe.test(String(availableUntil || '')) ? String(availableUntil) : '22:00';
    const normalizedEmail = email?.trim() ? email.trim().toLowerCase() : '';
    if (normalizedEmail && password !== undefined && String(password).length < 6) {
      return res.status(400).json({ error: 'Driver password must be at least 6 characters.' });
    }
    const result = await updateState(s => {
      if (normalizedEmail && s.users.some(u => u.email.toLowerCase() === normalizedEmail)) {
        return { status: 409, error: 'Driver login email already exists.' };
      }
      const id = nextDriverId(s.drivers);
      const digits = String(phone).replace(/\D/g, '').slice(-4) || '0000';
      const maskedPhone = phone.includes('*') ? phone : `+63 917 *** ${digits}`;
      const hasComplianceTable = s.driverComplianceAvailable !== false;
      const driver = {
        id,
        organizationId: req.user.organizationId,
        name: name.trim(),
        licenseNo: licenseNo.trim().toUpperCase(),
        licenseExpiry: String(licenseExpiry || '').trim() || (hasComplianceTable ? '2028-06-30' : ''),
        accreditationNo: String(accreditationNo || (hasComplianceTable ? `BKM-ACC-${id.replace('DRV-', '')}` : '')).trim().toUpperCase(),
        accreditationExpiry: String(accreditationExpiry || '').trim() || (hasComplianceTable ? '2027-12-31' : ''),
        suspended: false,
        suspensionReason: null,
        phoneMasked: maskedPhone,
        unit: unit || null,
        online: false,
        tripsToday: 0,
        earnings: 0,
        battery: 80,
        status: 'offline',
        rating: 5.0,
        availableFrom: safeFrom,
        availableUntil: safeUntil,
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

      let safeAccount = null;
      if (normalizedEmail) {
        const userAccount = {
          id: `USR-${id}`,
          organizationId: req.user.organizationId,
          fullName: driver.name,
          email: normalizedEmail,
          phoneMasked: maskedPhone,
          role: 'driver',
          driverId: id,
          passwordHash: hashPassword(password || 'buktramco2026'),
          ra10173ConsentAt: new Date().toISOString(),
          isActive: true,
        };
        s.users.push(userAccount);
        pushAudit(s, req.user, 'user.create', 'user', userAccount.id, { role: 'driver', driverId: id, email: normalizedEmail });
        const { passwordHash: _p, ...safe } = userAccount;
        safeAccount = safe;
      }

      return { driver, account: safeAccount };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/account', requireAuth, requirePermission('drivers.manage.own'), async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = email?.trim() ? email.trim().toLowerCase() : '';
    if (!normalizedEmail) {
      return res.status(400).json({ error: 'Driver login email is required.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const result = await updateState(s => {
      const driver = s.drivers.find(d => d.id === req.params.id && d.organizationId === req.user.organizationId);
      if (!driver) return { status: 404, error: 'Driver not found.' };

      const existingByDriver = s.users.find(u => u.role === 'driver' && u.driverId === driver.id);
      const emailTaken = s.users.some(u => u.email.toLowerCase() === normalizedEmail && u.id !== existingByDriver?.id);
      if (emailTaken) {
        return { status: 409, error: 'Email is already assigned to another user account.' };
      }

      let account;
      if (existingByDriver) {
        existingByDriver.email = normalizedEmail;
        existingByDriver.fullName = driver.name;
        existingByDriver.passwordHash = hashPassword(password);
        existingByDriver.isActive = true;
        account = existingByDriver;
        pushAudit(s, req.user, 'user.driver_credentials_reset', 'user', account.id, { driverId: driver.id, email: normalizedEmail });
      } else {
        account = {
          id: `USR-${driver.id}`,
          organizationId: driver.organizationId,
          fullName: driver.name,
          email: normalizedEmail,
          phoneMasked: driver.phoneMasked,
          role: 'driver',
          driverId: driver.id,
          passwordHash: hashPassword(password),
          ra10173ConsentAt: new Date().toISOString(),
          isActive: true,
        };
        s.users.push(account);
        pushAudit(s, req.user, 'user.create', 'user', account.id, { role: 'driver', driverId: driver.id, email: normalizedEmail });
      }

      const { passwordHash: _p, ...safe } = account;
      return { account: safe };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requirePermission('drivers.manage.own'), async (req, res, next) => {
  try {
    const { name, licenseNo, licenseExpiry, accreditationNo, accreditationExpiry, suspended, suspensionReason, unit, availableFrom, availableUntil } = req.body || {};
    const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (availableFrom !== undefined && !timeRe.test(String(availableFrom))) {
      return res.status(400).json({ error: 'Shift start time must use HH:MM (24-hour) format.' });
    }
    if (availableUntil !== undefined && !timeRe.test(String(availableUntil))) {
      return res.status(400).json({ error: 'Shift end time must use HH:MM (24-hour) format.' });
    }
    const result = await updateState(s => {
      const driver = s.drivers.find(d => d.id === req.params.id && d.organizationId === req.user.organizationId);
      if (!driver) return { status: 404, error: 'Driver not found.' };
      if (suspended === true && s.bookings.some(b => b.driverId === driver.id && ['driver-en-route', 'arrived', 'in-progress'].includes(b.status))) {
        return { status: 409, error: 'Complete active trip before suspending this driver.' };
      }
      if (name?.trim()) driver.name = name.trim();
      if (licenseNo?.trim()) driver.licenseNo = licenseNo.trim().toUpperCase();
      if (licenseExpiry !== undefined) driver.licenseExpiry = String(licenseExpiry || '').trim();
      if (accreditationNo !== undefined) driver.accreditationNo = String(accreditationNo || '').trim().toUpperCase();
      if (accreditationExpiry !== undefined) driver.accreditationExpiry = String(accreditationExpiry || '').trim();
      if (availableFrom !== undefined) driver.availableFrom = String(availableFrom);
      if (availableUntil !== undefined) driver.availableUntil = String(availableUntil);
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
      if (suspended !== undefined) {
        const nextSuspended = Boolean(suspended);
        driver.suspended = nextSuspended;
        driver.suspensionReason = nextSuspended ? (String(suspensionReason || 'Administrative suspension').trim()) : null;
        const linkedUser = s.users.find(u => u.driverId === driver.id && u.organizationId === req.user.organizationId);
        if (nextSuspended) {
          driver.online = false;
          driver.status = 'suspended';
          driver.badgeLabel = 'SUSPENDED';
          const v = s.fleet.find(item => item.id === driver.unit);
          if (v && !v.tripId && !['charging', 'maintenance'].includes(v.status)) v.status = 'offline';
          if (linkedUser) linkedUser.isActive = false;
        } else {
          if (driver.status === 'suspended') driver.status = 'offline';
          driver.badgeLabel = 'VERIFIED DRIVER';
          if (linkedUser) linkedUser.isActive = true;
        }
        pushAudit(s, req.user, nextSuspended ? 'driver.suspend' : 'driver.reactivate', 'driver', driver.id, {
          reason: driver.suspensionReason,
          sessionRevoked: nextSuspended,
        });
      }
      pushAudit(s, req.user, 'driver.update', 'driver', driver.id, {
        name: driver.name,
        unit: driver.unit,
        suspended: Boolean(driver.suspended),
        availableFrom: driver.availableFrom,
        availableUntil: driver.availableUntil,
      });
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
    if (typeof online !== 'boolean') return res.status(400).json({ error: 'Choose online or offline.' });
    const result = await updateState(s => {
      const driver = s.drivers.find(d => d.id === req.params.id && d.organizationId === req.user.organizationId);
      if (!driver) return { status: 404, error: 'Driver not found.' };
      if (online && (driver.suspended || driver.status === 'suspended')) {
        return { status: 403, error: 'Suspended driver accounts cannot go online.' };
      }
      if (!online && s.bookings.some(b => b.driverId === driver.id && (['driver-en-route', 'arrived', 'in-progress'].includes(b.status) || (b.status === 'confirmed' && !b.isScheduled)))) {
        return { status: 409, error: 'Finish your current ride before going offline.' };
      }
      driver.online = online;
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
