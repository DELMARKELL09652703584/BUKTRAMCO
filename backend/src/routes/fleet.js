import { Router } from 'express';
import { roleHasPermission } from '../config/permissions.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { cacheSet } from '../services/cacheService.js';
import { latLngToMapPercent } from '../services/geoService.js';
import { pushAudit, pushNotification, readState, updateState } from '../services/store.js';
import { broadcastEvent } from '../services/wsHub.js';

const router = Router();

router.get('/', requireAuth, requirePermission('fleet.read.own'), async (req, res, next) => {
  try {
    const state = await readState();
    const fleet = state.fleet.filter(v => v.organizationId === req.user.organizationId);
    res.json({ fleet });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requirePermission('fleet.manage.own'), async (req, res, next) => {
  try {
    const { id, plate, model, driverId, battery = 85, zone = 'Valencia', location = 'Valencia City Plaza', ltfrbCaseNo = 'Pending Region X' } = req.body || {};
    if (!plate?.trim() || !model?.trim()) {
      return res.status(400).json({ error: 'Plate number and EV model are required.' });
    }
    const result = await updateState(s => {
      const nextNum = s.fleet.length + 1;
      const vehicleId = (id || `EV-${String(nextNum).padStart(2, '0')}`).toUpperCase();
      if (s.fleet.some(v => v.id === vehicleId || v.plate.toLowerCase() === plate.trim().toLowerCase())) {
        return { status: 409, error: 'Vehicle ID or plate number already exists.' };
      }
      const driver = driverId ? s.drivers.find(d => d.id === driverId) : null;
      const pct = Math.max(5, Math.min(100, Math.round(Number(battery))));
      const vehicle = {
        id: vehicleId,
        organizationId: req.user.organizationId,
        plate: plate.trim().toUpperCase(),
        model: model.trim(),
        driverId: driver?.id || null,
        driver: driver?.name || 'Unassigned',
        status: driver ? 'available' : 'offline',
        battery: pct,
        rangeKm: Math.round(pct * 2.4),
        location: location.trim(),
        zone,
        lat: zone === 'Malaybalay' ? 28 : 50,
        lng: zone === 'Malaybalay' ? 44 : 62,
        ltfrbCaseNo: ltfrbCaseNo.trim(),
        franchiseStatus: 'Pending Region X validation',
        meterCalibratedAt: new Date().toISOString().slice(0, 10),
        tripId: null,
      };
      if (driver) driver.unit = vehicleId;
      s.fleet.push(vehicle);
      pushAudit(s, req.user, 'vehicle.create', 'vehicle', vehicleId, { plate: vehicle.plate, model: vehicle.model });
      return { vehicle };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!roleHasPermission(req.user.role, 'fleet.manage.own') && !roleHasPermission(req.user.role, 'ev.manage.own')) {
      return res.status(403).json({ error: 'Not authorized to update vehicle records.' });
    }
    const {
      status, driverId, franchiseStatus, ltfrbCaseNo, location, zone,
      odometerKm, insuranceExpiry, registrationExpiry, lastInspectionAt, repairEntry,
    } = req.body || {};
    const result = await updateState(s => {
      const unit = s.fleet.find(v => v.id === req.params.id && v.organizationId === req.user.organizationId);
      if (!unit) return { status: 404, error: 'Vehicle not found.' };
      if (status) unit.status = status;
      if (driverId !== undefined) {
        const drv = s.drivers.find(d => d.id === driverId);
        unit.driverId = drv?.id || null;
        unit.driver = drv?.name || 'Unassigned';
        if (drv) drv.unit = unit.id;
      }
      if (franchiseStatus !== undefined) unit.franchiseStatus = franchiseStatus;
      if (ltfrbCaseNo !== undefined) unit.ltfrbCaseNo = ltfrbCaseNo;
      if (location !== undefined) unit.location = location;
      if (zone !== undefined) unit.zone = zone;
      if (odometerKm !== undefined) unit.odometerKm = Math.max(0, Math.round(Number(odometerKm || 0)));
      if (insuranceExpiry !== undefined) unit.insuranceExpiry = String(insuranceExpiry || '').trim();
      if (registrationExpiry !== undefined) unit.registrationExpiry = String(registrationExpiry || '').trim();
      if (lastInspectionAt !== undefined) unit.lastInspectionAt = String(lastInspectionAt || '').trim();
      if (repairEntry && repairEntry.notes?.trim()) {
        if (!unit.repairHistory) unit.repairHistory = [];
        unit.repairHistory.unshift({
          id: `REP-${Date.now().toString(36).toUpperCase().slice(-5)}`,
          notes: repairEntry.notes.trim(),
          costPhp: Math.max(0, Math.round(Number(repairEntry.costPhp || 0))),
          serviceProvider: String(repairEntry.serviceProvider || 'BUKTRAMCO Depot').trim(),
          recordedBy: req.user.fullName,
          recordedAt: new Date().toISOString(),
        });
      }
      pushAudit(s, req.user, 'vehicle.update', 'vehicle', unit.id, { status: unit.status, odometerKm: unit.odometerKm });
      return { vehicle: unit };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/telemetry', requireAuth, async (req, res, next) => {
  try {
    if (!roleHasPermission(req.user.role, 'vehicle.status.update.assigned')
      && !roleHasPermission(req.user.role, 'ev.manage.own')
      && !roleHasPermission(req.user.role, 'fleet.manage.own')) {
      return res.status(403).json({ error: 'Not authorized to update vehicle telemetry.' });
    }
    const { battery, location, lat, lng, speedKph = 0 } = req.body || {};
    if (battery !== undefined && (!Number.isInteger(battery) || battery < 0 || battery > 100)) {
      return res.status(400).json({ error: 'Enter a battery level from 0 to 100%.' });
    }
    if ((lat !== undefined || lng !== undefined) && (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)) {
      return res.status(400).json({ error: 'Invalid GPS coordinates.' });
    }
    const result = await updateState(s => {
      const unit = s.fleet.find(v => v.id === req.params.id && v.organizationId === req.user.organizationId);
      if (!unit) return { status: 404, error: 'Vehicle not found.' };
      if (req.user.role === 'driver' && unit.driverId !== req.user.driverId) {
        return { status: 403, error: 'Drivers can only update telemetry for their assigned EV.' };
      }
      if (battery !== undefined) {
        const pct = battery;
        unit.battery = pct;
        unit.rangeKm = Math.round(pct * 2.3);
        const lowPct = s.rangePolicy.lowBatteryThresholdPct || 25;
        if (unit.status === 'available' && pct <= lowPct) {
          unit.status = 'low-battery';
          pushNotification(s, 'alert', `${unit.id} battery entered low threshold (${pct}% · ${unit.rangeKm} km).`, unit.organizationId, 'fleet_officer');
        } else if (unit.status === 'low-battery' && pct > lowPct) {
          unit.status = 'available';
        }
      }
      if (location) unit.location = String(location).trim();
      if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
        const numLat = Number(lat);
        const numLng = Number(lng);
        unit.currentLat = numLat;
        unit.currentLng = numLng;
        const pctCoords = latLngToMapPercent(numLat, numLng);
        unit.lat = pctCoords.mapY;
        unit.lng = pctCoords.mapX;
        if (!location) unit.location = `GPS (${numLat.toFixed(4)}, ${numLng.toFixed(4)})`;
        if (!s.gpsLogs) s.gpsLogs = [];
        s.gpsLogs.unshift({
          id: `GPS-${Date.now().toString(36)}`,
          organizationId: unit.organizationId,
          vehicleId: unit.id,
          driverId: unit.driverId,
          lat: numLat,
          lng: numLng,
          speedKph: Number(speedKph) || 0,
          recordedAt: new Date().toISOString(),
        });
        if (s.gpsLogs.length > 100) s.gpsLogs.length = 100;
      }
      pushAudit(s, req.user, 'vehicle.telemetry_update', 'vehicle', unit.id, { battery: unit.battery, rangeKm: unit.rangeKm, location: unit.location });
      return { vehicle: unit };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    await cacheSet(`gps:${result.vehicle.id}`, {
      lat: result.vehicle.currentLat,
      lng: result.vehicle.currentLng,
      battery: result.vehicle.battery,
      updatedAt: new Date().toISOString(),
    });
    broadcastEvent('fleet.telemetry', { vehicle: result.vehicle });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
