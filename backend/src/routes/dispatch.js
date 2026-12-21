import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { broadcastEvent } from '../services/wsHub.js';
import { pushAudit, readState, updateState } from '../services/store.js';

const router = Router();

router.get('/range-policy', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    res.json({ rangePolicy: state.rangePolicy });
  } catch (err) {
    next(err);
  }
});

router.put('/range-policy', requireAuth, requirePermission('dispatch.manage.own'), async (req, res, next) => {
  try {
    const { pickupEstimateKm, chargingAccessKm, reserveKm, lowBatteryThresholdPct } = req.body || {};
    const clamp = (val, fallback) => {
      if (val === undefined) return fallback;
      const n = Math.round(Number(val));
      return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : fallback;
    };

    const result = await updateState(s => {
      s.rangePolicy = {
        ...s.rangePolicy,
        pickupEstimateKm: clamp(pickupEstimateKm, s.rangePolicy.pickupEstimateKm),
        chargingAccessKm: clamp(chargingAccessKm, s.rangePolicy.chargingAccessKm),
        reserveKm: clamp(reserveKm, s.rangePolicy.reserveKm),
        lowBatteryThresholdPct: clamp(lowBatteryThresholdPct, s.rangePolicy.lowBatteryThresholdPct || 25),
        updatedBy: req.user.fullName,
      };
      pushAudit(s, req.user, 'range_policy.update', 'range_guard_policy', s.rangePolicy.organizationId, s.rangePolicy);
      return { rangePolicy: s.rangePolicy };
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Slide 10: Connectivity resilience — idempotent batch replay for offline-buffered actions
router.post('/sync-offline', requireAuth, async (req, res, next) => {
  try {
    const { actions = [] } = req.body || {};
    if (req.user.role !== 'driver' || !req.user.driverId) return res.status(403).json({ error: 'Driver sign-in required.' });
    if (!Array.isArray(actions) || actions.length > 250) {
      return res.status(400).json({ error: 'actions array is required.' });
    }
    const results = await updateState(s => {
      const processed = [];
      for (const action of actions) {
        if (!action || !action.syncId) continue;
        if (action.type === 'telemetry' && action.vehicleId) {
          const unit = s.fleet.find(v => v.id === action.vehicleId);
          if (!unit || unit.organizationId !== req.user.organizationId || unit.driverId !== req.user.driverId) return { status: 403, error: 'Vehicle is not assigned to you.' };
          if (Number.isFinite(action.lat) && Number.isFinite(action.lng) && Math.abs(action.lat) <= 90 && Math.abs(action.lng) <= 180) {
            unit.currentLat = action.lat;
            unit.currentLng = action.lng;
          }
          if (Number.isFinite(action.battery)) {
            if (!Number.isInteger(action.battery) || action.battery < 0 || action.battery > 100) return { status: 400, error: 'Invalid battery level.' };
            const pct = action.battery;
            if (['available','low-battery'].includes(unit.status)) unit.status = pct <= (s.rangePolicy.lowBatteryThresholdPct || 25) ? 'low-battery' : 'available';
            unit.battery = pct;
            unit.rangeKm = Math.round(pct * 2.3);
          }
          processed.push({ syncId: action.syncId, status: 'synced' });
        } else if (action.type === 'stage' && action.bookingId) {
          const booking = s.bookings.find(b => b.id === action.bookingId);
          if (!booking || booking.organizationId !== req.user.organizationId || booking.driverId !== req.user.driverId) return { status: 403, error: 'Trip is not assigned to you.' };
          if (!['arrived','in-progress'].includes(action.stage)) return { status: 400, error: 'Invalid offline stage.' };
          if (action.timestamp && !Number.isFinite(Date.parse(action.timestamp))) return { status: 400, error: 'Invalid action date.' };
          if (booking) {
            booking.offlineBuffered = true;
            if (action.stage === 'arrived' && booking.status === 'driver-en-route') {
              booking.stage = 'arrived';
              booking.status = 'arrived';
              booking.pickedUpAtIso = action.timestamp || new Date().toISOString();
            } else if (action.stage === 'in-progress' && booking.status === 'arrived') {
              booking.stage = 'in-progress';
              booking.status = 'in-progress';
              booking.tripStartedAtIso = action.timestamp || new Date().toISOString();
            } else if (![action.stage, 'in-progress', 'completed'].includes(booking.status)) {
              return { status: 409, error: 'Check the current trip status before syncing.' };
            }
          }
          processed.push({ syncId: action.syncId, status: 'synced' });
        }
      }
      if (processed.length) {
        pushAudit(s, req.user, 'offline.sync_batch', 'sync', null, { count: processed.length });
      }
      return { syncedCount: processed.length, processed };
    });

    if (results.error) return res.status(results.status).json({ error: results.error });
    if (results.syncedCount) broadcastEvent('sync.completed', { organizationId: req.user.organizationId });
    return res.json(results);
  } catch (err) {
    next(err);
  }
});

export default router;
