import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { pushAudit, pushNotification, readState, updateState } from '../services/store.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    const orgId = req.user.organizationId;
    const visible = record => record.organizationId === orgId && (req.user.role === 'driver'
      ? state.fleet.some(v => v.id === record.vehicleId && v.driverId === req.user.driverId && v.organizationId === orgId)
      : ['cooperative_admin', 'executive_management', 'operations_manager', 'management', 'dispatch', 'fleet_officer'].includes(req.user.role));
    res.json({
      stations: state.chargingStations.filter(s => s.organizationId === orgId),
      sessions: state.chargingSessions.filter(s => visible(s) && (req.user.role !== 'driver' || s.driverId === req.user.driverId)),
      downtimeRecords: state.downtimeRecords.filter(visible),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/sessions', requireAuth, requirePermission('charging.manage.own'), async (req, res, next) => {
  try {
    const { vehicleId, stationId, notes = 'Scheduled shift recharge' } = req.body || {};
    if (!vehicleId || !stationId) {
      return res.status(400).json({ error: 'vehicleId and stationId are required.' });
    }
    const result = await updateState(s => {
      const unit = s.fleet.find(v => v.id === vehicleId && v.organizationId === req.user.organizationId);
      const station = s.chargingStations.find(st => st.id === stationId && st.organizationId === req.user.organizationId);
      if (!unit || !station) return { status: 404, error: 'Vehicle or charging station not found.' };
      if (req.user.role === 'driver' && unit.driverId !== req.user.driverId) {
        return { status: 403, error: 'Drivers can only start charging for their assigned vehicle.' };
      }
      if (['maintenance','charging'].includes(unit.status) || s.chargingSessions.some(c => c.vehicleId === unit.id && c.status === 'charging')) return { status: 409, error: 'Vehicle is unavailable or already charging.' };
      if (unit.tripId) return { status: 409, error: `${unit.id} is currently assigned to active trip ${unit.tripId}.` };
      if (station.availableBays <= 0 || station.status === 'maintenance') {
        return { status: 409, error: `${station.name} has no available bays (${station.status}).` };
      }

      const id = `CS-${String(s.chargingSessions.length + 1).padStart(2, '0')}-${Date.now().toString(36).slice(-3)}`;
      const session = {
        id,
        organizationId: req.user.organizationId,
        vehicleId: unit.id,
        stationId: station.id,
        stationName: station.name,
        driverId: unit.driverId,
        driverName: unit.driver,
        startBatteryPct: unit.battery,
        endBatteryPct: null,
        energyKwh: null,
        status: 'charging',
        notes: notes.trim(),
        startedAt: new Date().toISOString(),
        endedAt: null,
      };
      s.chargingSessions.unshift(session);

      station.availableBays = Math.max(0, station.availableBays - 1);
      if (station.availableBays === 0) station.status = 'busy';

      unit.status = 'charging';
      unit.location = station.name;

      const dtId = `DT-${String(s.downtimeRecords.length + 1).padStart(2, '0')}-${Date.now().toString(36).slice(-3)}`;
      const downtime = {
        id: dtId,
        organizationId: req.user.organizationId,
        vehicleId: unit.id,
        reason: 'charging',
        notes: `Charging at ${station.name}: ${notes.trim()}`,
        startedAt: new Date().toISOString(),
        resolvedAt: null,
        resolvedBy: null,
      };
      s.downtimeRecords.unshift(downtime);

      pushAudit(s, req.user, 'charging.start', 'charging_session', id, { vehicleId: unit.id, stationId: station.id });
      pushNotification(s, 'info', `${unit.id} started charging at ${station.name} (${unit.battery}%).`, unit.organizationId, 'fleet_officer');
      return { session, unit, station, downtime };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/sessions/:id/complete', requireAuth, requirePermission('charging.manage.own'), async (req, res, next) => {
  try {
    const { endBatteryPct, energyKwh } = req.body || {};
    if (!Number.isInteger(endBatteryPct) || endBatteryPct < 0 || endBatteryPct > 100 ||
        (energyKwh !== undefined && (!Number.isFinite(energyKwh) || energyKwh < 0 || energyKwh > 500))) {
      return res.status(400).json({ error: 'Enter the actual battery level and a valid energy reading.' });
    }
    const result = await updateState(s => {
      const session = s.chargingSessions.find(c => c.id === req.params.id && c.organizationId === req.user.organizationId);
      if (req.user.role === 'driver' && session?.driverId !== req.user.driverId) return { status: 403, error: 'Select your own charging session.' };
      if (!session) return { status: 404, error: 'Charging session not found.' };
      if (session.status === 'completed') return { status: 409, error: 'Charging session already completed.' };

      const unit = s.fleet.find(v => v.id === session.vehicleId);
      const station = s.chargingStations.find(st => st.id === session.stationId);
      if (endBatteryPct < session.startBatteryPct) return { status: 400, error: 'Battery cannot be below its starting level.' };
      const finalPct = endBatteryPct;

      session.status = 'completed';
      session.endBatteryPct = finalPct;
      session.energyKwh = energyKwh ?? null;
      session.endedAt = new Date().toISOString();

      if (unit) {
        unit.battery = finalPct;
        unit.rangeKm = Math.round(finalPct * 2.5);
        const online = s.drivers.find(d => d.id === unit.driverId)?.online;
        unit.status = !online ? 'offline' : finalPct <= (s.rangePolicy.lowBatteryThresholdPct || 25) ? 'low-battery' : 'available';
      }
      if (station) {
        station.availableBays = Math.min(station.totalBays, station.availableBays + 1);
        if (station.status === 'busy' && station.availableBays > 0) station.status = 'operational';
      }

      for (const dt of s.downtimeRecords) {
        if (dt.vehicleId === session.vehicleId && dt.reason === 'charging' && !dt.resolvedAt) {
          dt.resolvedAt = new Date().toISOString();
          dt.resolvedBy = req.user.fullName;
        }
      }

      pushAudit(s, req.user, 'charging.complete', 'charging_session', session.id, { vehicleId: session.vehicleId, endBatteryPct: finalPct });
      pushNotification(s, 'success', `${session.vehicleId} finished charging (${finalPct}% · ${unit?.rangeKm || 0} km).`, session.organizationId, 'fleet_officer');
      return { session, unit, station };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/downtime', requireAuth, requirePermission('charging.manage.own'), async (req, res, next) => {
  try {
    const { vehicleId, reason = 'maintenance', notes, costPhp = 0, serviceProvider = '' } = req.body || {};
    if (!['maintenance', 'inspection', 'low-battery', 'connectivity'].includes(reason) || !vehicleId ||
        typeof notes !== 'string' || !notes.trim() || notes.length > 500 || typeof serviceProvider !== 'string' || !Number.isFinite(Number(costPhp))) {
      return res.status(400).json({ error: 'vehicleId and notes are required.' });
    }
    const safeCost = Math.max(0, Math.round(Number(costPhp || 0)));
    const result = await updateState(s => {
      const unit = s.fleet.find(v => v.id === vehicleId && v.organizationId === req.user.organizationId);
      if (req.user.role === 'driver' && unit?.driverId !== req.user.driverId) return { status: 403, error: 'Select your assigned vehicle.' };
      if (!unit) return { status: 404, error: 'Vehicle not found.' };
      if (unit.tripId || unit.status === 'charging' || s.downtimeRecords.some(d => d.vehicleId === vehicleId && !d.resolvedAt)) {
        return { status: 409, error: 'Complete the current trip, charging session or hold first.' };
      }
      const id = `DT-${String(s.downtimeRecords.length + 1).padStart(2, '0')}-${Date.now().toString(36).slice(-3)}`;
      const record = {
        id,
        organizationId: req.user.organizationId,
        vehicleId: unit.id,
        reason,
        notes: safeCost > 0
          ? `${notes.trim()} (${serviceProvider.trim() || 'Service'} · ₱${safeCost})`
          : notes.trim(),
        costPhp: safeCost,
        serviceProvider: serviceProvider.trim(),
        startedAt: new Date().toISOString(),
        resolvedAt: null,
        resolvedBy: null,
      };
      s.downtimeRecords.unshift(record);
      if (reason === 'maintenance' || reason === 'inspection' || safeCost > 0) {
        if (!unit.repairHistory) unit.repairHistory = [];
        unit.repairHistory.unshift({
          id,
          notes: notes.trim(),
          costPhp: safeCost,
          serviceProvider: serviceProvider.trim() || 'BUKTRAMCO Service',
          recordedBy: req.user.fullName,
          recordedAt: record.startedAt,
        });
      }
      if (!unit.tripId) {
        unit.status = reason === 'charging' ? 'charging' : reason === 'low-battery' ? 'low-battery' : 'maintenance';
      }
      pushAudit(s, req.user, 'downtime.create', 'downtime_record', id, { vehicleId: unit.id, reason });
      pushNotification(s, 'alert', `${unit.id} downtime logged (${reason}): ${notes.trim()}`, unit.organizationId, 'fleet_officer');
      return { downtime: record, unit };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/downtime/:id/resolve', requireAuth, requirePermission('charging.manage.own'), async (req, res, next) => {
  try {
    const result = await updateState(s => {
      const record = s.downtimeRecords.find(d => d.id === req.params.id && d.organizationId === req.user.organizationId);
      if (!record) return { status: 404, error: 'Downtime record not found.' };
      const unit = s.fleet.find(v => v.id === record.vehicleId && v.organizationId === req.user.organizationId);
      if (req.user.role === 'driver' && unit?.driverId !== req.user.driverId) return { status: 403, error: 'Select your assigned vehicle.' };
      if (record.resolvedAt) return { status: 409, error: 'This hold was already resolved.' };
      if (record.reason === 'charging' && unit?.status === 'charging') return { status: 409, error: 'Finish the charging session first.' };
      record.resolvedAt = new Date().toISOString();
      record.resolvedBy = req.user.fullName;
      if (unit && !unit.tripId && unit.status !== 'charging') {
        const online = s.drivers.find(d => d.id === unit.driverId)?.online;
        unit.status = !online ? 'offline' : unit.battery <= (s.rangePolicy.lowBatteryThresholdPct || 25) ? 'low-battery' : 'available';
      }
      pushAudit(s, req.user, 'downtime.resolve', 'downtime_record', record.id, { vehicleId: record.vehicleId });
      return { downtime: record, unit };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
