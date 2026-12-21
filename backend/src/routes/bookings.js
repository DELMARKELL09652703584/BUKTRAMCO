import { checkoutEnabled, onlineMethods } from '../services/paymongo.js';
import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { roleHasPermission } from '../config/permissions.js';
import { computeSettlementAmounts, detectServiceAreaId, estimateDistanceKm, estimateFarePhp } from '../services/fareService.js';
import { haversineKm, resolveCoordinates } from '../services/geoService.js';
import { computeRequiredRangeKm, evaluateVehicleEligibility } from '../services/rangeGuard.js';
import { evaluateDriverSelection, findScheduleConflict, getBookingTimeWindow, recordStatusTransition } from '../services/scheduleService.js';
import { pushAudit, pushNotification, readState, updateState } from '../services/store.js';
import {
  cleanText,
  decryptSensitiveValue,
  encryptSensitiveValue,
  findProhibitedPaymentSecrets,
  isCardMethod,
  signTransactionIntegrity,
  SUPPORTED_PAYMENT_METHODS,
  validateAndNormalizePayment,
} from '../services/paymentCrypto.js';
import { broadcastEvent } from '../services/wsHub.js';

const router = Router();

// A street hail may have no app account. Never turn a personal trip alert
// into a broadcast to unrelated passengers or every driver.
function notifyBooking(state, type, message, organizationId, role, userId) {
  if (!userId && ['passenger', 'driver'].includes(role)) role = 'dispatch';
  return pushNotification(state, type, message, organizationId, role, userId);
}

function formatMethodForLedger(method, cardMeta = {}) {
  if (method === 'QR Ph') return 'QR Ph (pending)';
  if (method === 'GCash') {
    return cardMeta.cardLast4 ? 'GCash · •••• ' + cardMeta.cardLast4 : 'GCash';
  }
  if (isCardMethod(method)) {
    const details = [cardMeta.cardBrand, cardMeta.cardLast4 ? `•••• ${cardMeta.cardLast4}` : null].filter(Boolean).join(' ');
    return details ? `${method} · ${details}` : method;
  }
  return 'Cash';
}

function presentBookingForClient(b) {
  if (!b) return b;
  const { cardholderNameEnc: _name, cardExpiryEnc: _exp, gcashPhoneEnc, ...rest } = b;
  return {
    ...rest,
    cardholderName: null,
    cardExpiry: null,
    gcashPhoneMasked: decryptSensitiveValue(gcashPhoneEnc) ?? b.gcashPhoneMasked ?? null,
  };
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    const { role, id: userId, driverId, organizationId } = req.user;
    if (role === 'super_admin') {
      return res.status(403).json({ error: 'Super Admin role is restricted from operational booking records.' });
    }
    let items = state.bookings.filter(b => b.organizationId === organizationId);
    if (role === 'passenger') {
      items = items.filter(b => b.passengerUserId === userId);
    } else if (role === 'driver') {
      items = items.filter(b => b.driverId === driverId || b.selectedDriverId === driverId);
    }
    res.json({ bookings: items.map(presentBookingForClient) });
  } catch (err) {
    next(err);
  }
});

// Eligible drivers endpoint for Passenger "Choose Your Driver" & "Schedule a Ride"
router.get('/eligible-drivers', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    const { pickup = 'Valencia City Plaza', dropoff = 'Malaybalay Public Market', scheduledAt = '' } = req.query;
    const distanceKm = estimateDistanceKm(String(pickup), String(dropoff));
    const pickupCoords = resolveCoordinates(String(pickup));
    if (scheduledAt && !Number.isFinite(Date.parse(scheduledAt))) return res.status(400).json({ error: 'Invalid pickup time.' });
    const scheduledAtIso = scheduledAt ? new Date(String(scheduledAt)).toISOString() : null;

    const drivers = state.drivers
      .filter(d => d.organizationId === req.user.organizationId)
      .map(d => {
        const vehicle = state.fleet.find(v => v.id === d.unit);
        const evalResult = evaluateDriverSelection(d, vehicle, { distanceKm, scheduledAtIso }, state);
        const distKm = vehicle
          ? haversineKm(vehicle.currentLat || 7.9064, vehicle.currentLng || 125.0942, pickupCoords.lat, pickupCoords.lng)
          : 99;
        return {
          id: d.id,
          name: d.name,
          rating: d.rating,
          badgeLabel: d.badgeLabel || null,
          avatarColor: d.avatarColor || '#184a3a',
          online: d.online,
          availableFrom: d.availableFrom || '05:00',
          availableUntil: d.availableUntil || '22:00',
          unit: vehicle?.id || null,
          vehicleModel: vehicle?.model || 'Unassigned',
          plate: vehicle?.plate || '—',
          battery: vehicle?.battery ?? 0,
          rangeKm: vehicle?.rangeKm ?? 0,
          vehicleStatus: vehicle?.status || 'offline',
          location: vehicle?.zone || null,
          etaMin: evalResult.eligible ? Math.max(2, Math.round(distKm * 2.4)) : null,
          eligible: evalResult.eligible,
          requiredRangeKm: evalResult.requiredRangeKm,
          reason: evalResult.reason,
        };
      })
      .sort((a, b) => Number(b.eligible) - Number(a.eligible) || (a.etaMin ?? 99) - (b.etaMin ?? 99));

    const areas = state.serviceAreas.filter(a => a.organizationId === req.user.organizationId);
    const area = areas.find(a => a.id === detectServiceAreaId(pickup, dropoff, areas));
    res.json({ distanceKm, fare: estimateFarePhp(distanceKm, area), scheduledAtIso, drivers });
  } catch (err) {
    next(err);
  }
});

// Create Ride Booking (Passenger chooses Driver + Schedule OR Dispatch creates Hotline/Street-hail)
// IMPORTANT: Even when passenger selects a driver, status starts as 'pending' (NOT accepted/confirmed)
// until the selected driver explicitly clicks Accept!
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const prohibitedError = findProhibitedPaymentSecrets(req.body);
    if (prohibitedError) {
      return res.status(400).json({ error: prohibitedError });
    }
    const {
      pickup,
      dropoff,
      payment = 'Cash',
      cardBrand = null,
      cardLast4 = null,
      cardholderName = null,
      cardExpiry = null,
      gcashNumber = null,
      gcashAccountName = null,
      passenger,
      channel = 'app',
      discountNote = 'None',
      selectedDriverId = null,
      scheduledAt = null,
      clientSyncId,
      offlineBuffered = false,
    } = req.body || {};

    if (!['app', 'hotline', 'street-hail'].includes(channel)) return res.status(400).json({ error: 'Invalid booking channel.' });
    const isAssisted = channel === 'hotline' || channel === 'street-hail';
    const requiredPerm = isAssisted ? 'rides.create.assisted' : 'rides.create.own';

    if (!roleHasPermission(req.user.role, requiredPerm) && !roleHasPermission(req.user.role, 'dispatch.manage.own')) {
      return res.status(403).json({ error: `Permission '${requiredPerm}' required.` });
    }
    if (typeof pickup !== 'string' || typeof dropoff !== 'string' || !pickup.trim() || !dropoff.trim() || pickup.length > 180 || dropoff.length > 180) {
      return res.status(400).json({ error: 'Pickup and drop-off locations are required.' });
    }
    if (pickup.trim().toLowerCase() === dropoff.trim().toLowerCase()) {
      return res.status(400).json({ error: 'Pickup and drop-off must be different locations.' });
    }
    const cardMeta = validateAndNormalizePayment({
      payment,
      cardBrand,
      cardLast4,
      cardholderName,
      cardExpiry,
      gcashNumber,
      gcashAccountName,
      requireStrictDetails: false,
    });
    if (cardMeta.error) {
      return res.status(400).json({ error: cardMeta.error });
    }

    let scheduledAtIso = null;
    if (scheduledAt) {
      const parsed = new Date(scheduledAt);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ error: 'Invalid scheduled date and time.' });
      }
      if (parsed.getTime() <= Date.now()) return res.status(400).json({ error: 'Choose a future pickup time.' });
      scheduledAtIso = parsed.toISOString();
    }

    const result = await updateState(s => {
      if (clientSyncId) {
        const existing = s.bookings.find(b => b.clientSyncId === clientSyncId);
        if (existing && (existing.organizationId !== req.user.organizationId || existing.passengerUserId !== req.user.id)) return { status: 409, error: 'Booking reference unavailable.' };
        if (existing) return { booking: existing, deduplicated: true };
      }

      const distanceKm = estimateDistanceKm(pickup, dropoff);
      const areaId = detectServiceAreaId(pickup, dropoff, s.serviceAreas);
      const area = s.serviceAreas.find(a => a.id === areaId);
      const fare = estimateFarePhp(distanceKm, area);
      const nextNum = Math.max(2043, ...s.bookings.map(b => Number(String(b.id).replace('BK-', '')) || 0)) + 1;
      const id = `BK-${nextNum}`;
      const required = computeRequiredRangeKm(distanceKm, s.rangePolicy);

      let chosenDriver = null;
      let chosenVehicle = null;
      let assignmentMode = isAssisted ? 'dispatch_manual' : 'passenger_selected';

      if (selectedDriverId) {
        chosenDriver = s.drivers.find(d => d.id === selectedDriverId && d.organizationId === req.user.organizationId);
        chosenVehicle = chosenDriver ? s.fleet.find(v => v.id === chosenDriver.unit) : null;
        const selectionCheck = evaluateDriverSelection(chosenDriver, chosenVehicle, { distanceKm, scheduledAtIso }, s);
        if (!selectionCheck.eligible) {
          return { status: 409, error: `Selected driver ${chosenDriver?.name || selectedDriverId} is unavailable: ${selectionCheck.reason}` };
        }
      }

      const suggestedUnit = chosenVehicle
        || s.fleet.find(v => v.organizationId === req.user.organizationId && evaluateVehicleEligibility(v, distanceKm, s.rangePolicy).eligible)
        || null;

      const pickupCoords = resolveCoordinates(pickup);
      const dropoffCoords = resolveCoordinates(dropoff);
      const areaWarning = area?.authorityStatus === 'planned_authority_pending'
        ? `Coverage notice: ${area.municipality} is outside active Valencia/Malaybalay pilot authority.`
        : null;

      const booking = {
        id,
        organizationId: req.user.organizationId,
        passengerUserId: channel === 'app' ? req.user.id : null,
        passenger: isAssisted ? cleanText(passenger || req.user.fullName, 80) : req.user.fullName,
        passengerPhoneMasked: req.user.phoneMasked || '+63 917 *** 0000',
        pickup: pickup.trim(),
        dropoff: dropoff.trim(),
        pickupCoords,
        dropoffCoords,
        serviceAreaId: areaId,
        fare,
        meterFare: null,
        discount: 0,
        discountReason: discountNote || 'None',
        status: 'pending',
        stage: 'pending',
        channel,
        payment,
        cardBrand: cardMeta.cardBrand,
        cardLast4: cardMeta.cardLast4,
        cardholderNameEnc: encryptSensitiveValue(cardMeta.cardholderName),
        cardExpiryEnc: encryptSensitiveValue(cardMeta.cardExpiry),
        gcashPhoneEnc: encryptSensitiveValue(cardMeta.gcashPhoneMasked),
        requestedAt: new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
        requestedAtIso: new Date().toISOString(),
        scheduledAtIso,
        isScheduled: Boolean(scheduledAtIso),
        selectedDriverId: chosenDriver?.id || null,
        driverResponse: 'pending',
        driverRespondedAtIso: null,
        assignmentMode: chosenDriver ? assignmentMode : 'dispatch_manual',
        matchedAtIso: null,
        offerExpiresAtIso: chosenDriver ? new Date(Date.now() + 180000).toISOString() : null,
        acceptedAtIso: null,
        pickedUpAtIso: null,
        tripStartedAtIso: null,
        completedAtIso: null,
        distanceKm,
        etaMin: suggestedUnit ? 5 : null,
        rangeRequired: required,
        suggestedUnit: suggestedUnit?.id || null,
        unit: chosenVehicle?.id || null,
        vehicleModel: chosenVehicle?.model || null,
        vehiclePlate: chosenVehicle?.plate || null,
        driverId: chosenDriver?.id || null,
        driver: chosenDriver?.name || null,
        note: areaWarning || (chosenDriver
          ? `Awaiting ${chosenDriver.name} acceptance`
          : (suggestedUnit ? null : `No eligible EV meets ${required} km range requirement`)),
        clientSyncId: clientSyncId || null,
        offlineBuffered: Boolean(offlineBuffered),
        feedback: null,
      };

      s.bookings.unshift(booking);
      if (!s.driverAssignments) s.driverAssignments = [];
      if (chosenDriver) {
        s.driverAssignments.unshift({
          id: `ASG-${id}-${Date.now().toString(36).slice(-3)}`,
          organizationId: req.user.organizationId,
          bookingId: id,
          driverId: chosenDriver.id,
          vehicleId: chosenVehicle?.id || null,
          assignmentMode,
          assignedByUserId: req.user.id,
          assignedByRole: req.user.role,
          createdAt: new Date().toISOString(),
        });
      }

      recordStatusTransition(
        s,
        { ...booking, status: null },
        'pending',
        req.user,
        chosenDriver
          ? `Passenger selected ${chosenDriver.name} (${chosenVehicle?.id || ''})${scheduledAtIso ? ` for ${new Date(scheduledAtIso).toLocaleString('en-PH')}` : ''}`
          : 'Submitted to dispatch queue',
      );

      pushAudit(s, req.user, 'booking.create', 'booking', booking.id, {
        channel,
        payment,
        cardBrand: cardMeta.cardBrand,
        cardLast4: cardMeta.cardLast4,
        selectedDriverId: chosenDriver?.id || null,
        isScheduled: Boolean(scheduledAtIso),
      });

      if (chosenDriver) {
        notifyBooking(
          s,
          'info',
          `New Ride Request ${id} for ${chosenDriver.name}: ${booking.pickup} → ${booking.dropoff}${scheduledAtIso ? ` (${new Date(scheduledAtIso).toLocaleString('en-PH')})` : ' (Now)'}.`,
          req.user.organizationId,
          'driver',
          s.users.find(u => u.driverId === chosenDriver.id)?.id,
        );
      }
      notifyBooking(
        s,
        'info',
        `New ${channel} booking ${id}${chosenDriver ? ` requesting ${chosenDriver.name}` : ''}.`,
        req.user.organizationId,
        'dispatch',
      );

      return { booking: presentBookingForClient(booking) };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    const safeResult = { ...result, booking: presentBookingForClient(result.booking) };
    if (!safeResult.deduplicated) {
      broadcastEvent('booking.created', { booking: safeResult.booking });
    }
    return res.status(safeResult.deduplicated ? 200 : 201).json(safeResult);
  } catch (err) {
    next(err);
  }
});

// Driver logs street-hail directly
router.post('/street-hail', requireAuth, requirePermission('trips.street_hail.create'), async (req, res, next) => {
  try {
    const prohibitedError = findProhibitedPaymentSecrets(req.body);
    if (prohibitedError) {
      return res.status(400).json({ error: prohibitedError });
    }
    const { pickup, dropoff, payment = 'Cash', cardBrand = null, cardLast4 = null, cardholderName = null, cardExpiry = null, gcashNumber = null, gcashAccountName = null, passenger = 'Street-hail passenger', vehicleId } = req.body || {};
    if (typeof pickup !== 'string' || typeof dropoff !== 'string' || !pickup.trim() || !dropoff.trim() || pickup.length > 180 || dropoff.length > 180) {
      return res.status(400).json({ error: 'Pickup and drop-off locations are required for street hail.' });
    }
    if (pickup.trim().toLowerCase() === dropoff.trim().toLowerCase() || typeof passenger !== 'string' || !passenger.trim()) {
      return res.status(400).json({ error: 'Choose different stops and a passenger label.' });
    }
    const cardMeta = validateAndNormalizePayment({
      payment,
      cardBrand,
      cardLast4,
      cardholderName,
      cardExpiry,
      gcashNumber,
      gcashAccountName,
      requireStrictDetails: false,
    });
    if (cardMeta.error) {
      return res.status(400).json({ error: cardMeta.error });
    }
    const result = await updateState(s => {
      const driver = s.drivers.find(d => d.id === req.user.driverId);
      if (vehicleId && vehicleId !== driver?.unit) return { status: 403, error: 'Select your assigned vehicle.' };
      const targetUnitId = driver?.unit;
      const unit = s.fleet.find(v => v.id === targetUnitId);
      if (!driver || !unit || unit.driverId !== driver.id || unit.organizationId !== req.user.organizationId ||
          driver.organizationId !== req.user.organizationId) return { status: 404, error: 'Assigned driver or vehicle not found.' };
      if (!driver.online) return { status: 400, error: 'Driver must be Online to start a street-hail trip.' };
      if (unit.status !== 'available') return { status: 409, error: `${unit.id} is currently ${unit.status} and cannot take a street hail.` };

      const distanceKm = estimateDistanceKm(pickup, dropoff);
      const areaId = detectServiceAreaId(pickup, dropoff, s.serviceAreas);
      const area = s.serviceAreas.find(a => a.id === areaId);
      const fare = estimateFarePhp(distanceKm, area);
      const required = computeRequiredRangeKm(distanceKm, s.rangePolicy);
      const nowIso = new Date().toISOString();
      const nextNum = Math.max(2043, ...s.bookings.map(b => Number(String(b.id).replace('BK-', '')) || 0)) + 1;
      const id = `BK-${nextNum}`;

      const booking = {
        id,
        organizationId: req.user.organizationId,
        passengerUserId: null,
        passenger: passenger.trim(),
        passengerPhoneMasked: 'Walk-in',
        pickup: pickup.trim(),
        dropoff: dropoff.trim(),
        serviceAreaId: areaId,
        fare,
        meterFare: null,
        discount: 0,
        discountReason: 'None',
        status: 'in-progress',
        stage: 'in-progress',
        channel: 'street-hail',
        payment,
        cardBrand: cardMeta.cardBrand,
        cardLast4: cardMeta.cardLast4,
        cardholderNameEnc: encryptSensitiveValue(cardMeta.cardholderName),
        cardExpiryEnc: encryptSensitiveValue(cardMeta.cardExpiry),
        gcashPhoneEnc: encryptSensitiveValue(cardMeta.gcashPhoneMasked),
        requestedAt: new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
        requestedAtIso: nowIso,
        scheduledAtIso: null,
        isScheduled: false,
        selectedDriverId: driver.id,
        driverResponse: 'accepted',
        driverRespondedAtIso: nowIso,
        assignmentMode: 'street_hail',
        matchedAtIso: nowIso,
        acceptedAtIso: nowIso,
        pickedUpAtIso: nowIso,
        tripStartedAtIso: nowIso,
        completedAtIso: null,
        distanceKm,
        etaMin: 0,
        rangeRequired: required,
        suggestedUnit: unit.id,
        unit: unit.id,
        vehicleModel: unit.model,
        vehiclePlate: unit.plate,
        driverId: driver.id,
        driver: driver.name,
        note: unit.rangeKm < required ? `Low range warning (${unit.rangeKm}km < ${required}km)` : null,
        feedback: null,
      };

      unit.status = 'on-trip';
      unit.tripId = id;
      s.bookings.unshift(booking);
      recordStatusTransition(s, { ...booking, status: null }, 'in-progress', req.user, 'Driver initiated street-hail trip');
      pushAudit(s, req.user, 'booking.street_hail', 'booking', id, { unitId: unit.id, distanceKm, payment });
      return { booking: presentBookingForClient(booking) };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('booking.created', { booking: result.booking });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// Dispatch manually assigns EV unit (sets status: pending with driverResponse: pending for driver acceptance)
router.post('/:id/assign', requireAuth, requirePermission('dispatch.manage.own'), async (req, res, next) => {
  try {
    const { unitId, manualFallbackOverride = false, overrideNote = '' } = req.body || {};
    if (!unitId) return res.status(400).json({ error: 'unitId is required.' });

    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      const unit = s.fleet.find(v => v.id === unitId && v.organizationId === req.user.organizationId);
      if (!booking || !unit) return { status: 404, error: 'Booking or EV unit not found.' };
      if (!['pending', 'declined', 'timed_out'].includes(booking.status)) {
        return { status: 409, error: `${booking.id} is currently ${booking.status} and cannot be reassigned.` };
      }

      const eligibility = evaluateVehicleEligibility(unit, booking.distanceKm, s.rangePolicy);
      if (!eligibility.eligible) {
        const allowManual = Boolean(manualFallbackOverride && s.governance.manualDispatchFallback);
        if (!allowManual || unit.status !== 'available') {
          pushAudit(s, req.user, 'range_guard.blocked', 'booking', booking.id, { unitId, reason: eligibility.reason });
          return { status: 422, error: `EV Range Guard blocked ${unit.id}: ${eligibility.reason}.`, eligibility };
        }
        pushAudit(s, req.user, 'dispatch.manual_fallback_override', 'booking', booking.id, { unitId, overrideNote });
      }

      const driver = s.drivers.find(d => d.id === unit.driverId);
      const prevStatus = booking.status;
      const wasPreviouslyOffered = ['declined', 'timed_out'].includes(prevStatus) || (booking.driverId && booking.driverId !== (driver?.id || unit.driverId));
      booking.status = 'pending';
      booking.stage = 'pending';
      booking.suggestedUnit = unit.id;
      booking.unit = unit.id;
      booking.vehicleModel = unit.model;
      booking.vehiclePlate = unit.plate;
      booking.driverId = driver?.id || unit.driverId;
      booking.selectedDriverId = driver?.id || unit.driverId;
      booking.driver = driver?.name || unit.driver;
      booking.driverResponse = 'pending';
      booking.driverRespondedAtIso = null;
      booking.assignmentMode = 'dispatch_manual';
      booking.isReassigned = Boolean(wasPreviouslyOffered);
      booking.rangeRequired = eligibility.requiredRangeKm;
      booking.matchedAtIso = new Date().toISOString();
      booking.offerExpiresAtIso = new Date(Date.now() + 180000).toISOString();
      booking.note = `${wasPreviouslyOffered ? 'Reassigned' : 'Dispatched'} to ${booking.driver}; awaiting driver acceptance`;

      if (!s.driverAssignments) s.driverAssignments = [];
      s.driverAssignments.unshift({
        id: `ASG-${booking.id}-${Date.now().toString(36).slice(-3)}`,
        organizationId: booking.organizationId,
        bookingId: booking.id,
        driverId: booking.driverId,
        vehicleId: unit.id,
        assignmentMode: 'dispatch_manual',
        assignedByUserId: req.user.id,
        assignedByRole: req.user.role,
        createdAt: new Date().toISOString(),
      });
      recordStatusTransition(s, { ...booking, status: prevStatus }, 'pending', req.user, `Dispatch assigned ${unit.id} (${booking.driver})`);

      pushAudit(s, req.user, 'booking.assign', 'booking', booking.id, { unitId: unit.id, driver: booking.driver });
      notifyBooking(s, 'info', `${booking.id} dispatched to ${unit.id} (${booking.driver}). Awaiting driver acceptance.`, booking.organizationId, 'driver', s.users.find(u => u.driverId === booking.driverId)?.id);
      return { booking, unit };
    });

    if (result.error) return res.status(result.status).json(result);
    broadcastEvent('booking.updated', { booking: result.booking, unit: result.unit });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Automatic Matching (Dispatch picks closest eligible EV, sends to driver as pending acceptance)
router.post('/:id/auto-match', requireAuth, requirePermission('dispatch.manage.own'), async (req, res, next) => {
  try {
    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      if (!booking) return { status: 404, error: 'Booking not found.' };
      if (!['pending', 'declined', 'timed_out'].includes(booking.status)) return { status: 409, error: `${booking.id} is already ${booking.status}.` };

      const pickupCoords = booking.pickupCoords || resolveCoordinates(booking.pickup);
      const candidates = s.fleet
        .filter(v => v.organizationId === req.user.organizationId)
        .map(v => {
          const driver = s.drivers.find(d => d.id === v.driverId);
          const check = evaluateDriverSelection(driver, v, { distanceKm: booking.distanceKm, scheduledAtIso: booking.scheduledAtIso, excludeBookingId: booking.id }, s);
          const distKm = haversineKm(v.currentLat || 7.9064, v.currentLng || 125.0942, pickupCoords.lat, pickupCoords.lng);
          return { unit: v, driver, check, distKm };
        })
        .filter(c => c.check.eligible)
        .sort((a, b) => a.distKm - b.distKm);

      if (!candidates.length) {
        const required = computeRequiredRangeKm(booking.distanceKm, s.rangePolicy);
        return { status: 422, error: `No available EV meets the ${required} km Range Guard & schedule requirement for ${booking.id}.` };
      }

      const best = candidates[0];
      const unit = best.unit;
      const driver = best.driver;
      const prevStatus = booking.status;
      const wasPreviouslyOffered = ['declined', 'timed_out'].includes(prevStatus) || (booking.driverId && booking.driverId !== driver.id);

      booking.status = 'pending';
      booking.stage = 'pending';
      booking.suggestedUnit = unit.id;
      booking.unit = unit.id;
      booking.vehicleModel = unit.model;
      booking.vehiclePlate = unit.plate;
      booking.driverId = driver.id;
      booking.selectedDriverId = driver.id;
      booking.driver = driver.name;
      booking.driverResponse = 'pending';
      booking.driverRespondedAtIso = null;
      booking.assignmentMode = 'auto_match';
      booking.isReassigned = Boolean(wasPreviouslyOffered);
      booking.rangeRequired = best.check.requiredRangeKm;
      booking.etaMin = Math.max(3, Math.round(best.distKm * 2.5));
      booking.matchedAtIso = new Date().toISOString();
      booking.offerExpiresAtIso = new Date(Date.now() + 180000).toISOString();
      booking.note = `${wasPreviouslyOffered ? 'Reassigned via Auto-Match' : 'Auto-matched'} ${unit.id} (${driver.name}); awaiting driver acceptance`;

      recordStatusTransition(s, { ...booking, status: prevStatus }, 'pending', req.user, `Auto-matched ${unit.id} (${driver.name})`);
      pushAudit(s, req.user, 'booking.auto_match', 'booking', booking.id, { unitId: unit.id, pickupDistanceKm: Math.round(best.distKm * 10) / 10 });
      notifyBooking(s, 'info', `Auto-matched ${booking.id} to ${unit.id} (${driver.name}).`, booking.organizationId, 'driver', s.users.find(u => u.driverId === booking.driverId)?.id);
      return { booking, unit, pickupDistanceKm: Math.round(best.distKm * 10) / 10 };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('booking.updated', { booking: result.booking, unit: result.unit });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Passenger or Dispatch selects a new driver after a Decline
router.post('/:id/select-driver', requireAuth, async (req, res, next) => {
  try {
    const { driverId } = req.body || {};
    if (!driverId) return res.status(400).json({ error: 'driverId is required.' });
    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      if (!booking) return { status: 404, error: 'Booking not found.' };
      const isOwner = req.user.role === 'passenger' && (booking.passengerUserId === req.user.id);
      const isStaff = roleHasPermission(req.user.role, 'dispatch.manage.own');
      if (!isOwner && !isStaff) return { status: 403, error: 'Not authorized to change driver selection.' };
      if (!['pending', 'declined', 'timed_out'].includes(booking.status)) {
        return { status: 409, error: `Cannot re-select driver while status is ${booking.status}.` };
      }

      const driver = s.drivers.find(d => d.id === driverId && d.organizationId === req.user.organizationId);
      const vehicle = driver ? s.fleet.find(v => v.id === driver.unit) : null;
      const check = evaluateDriverSelection(driver, vehicle, { distanceKm: booking.distanceKm, scheduledAtIso: booking.scheduledAtIso, excludeBookingId: booking.id }, s);
      if (!check.eligible) {
        return { status: 409, error: `Driver ${driver?.name || driverId} unavailable: ${check.reason}` };
      }

      const prevStatus = booking.status;
      booking.status = 'pending';
      booking.stage = 'pending';
      booking.selectedDriverId = driver.id;
      booking.driverId = driver.id;
      booking.driver = driver.name;
      booking.unit = vehicle.id;
      booking.vehicleModel = vehicle.model;
      booking.vehiclePlate = vehicle.plate;
      booking.driverResponse = 'pending';
      booking.driverRespondedAtIso = null;
      booking.isReassigned = ['declined', 'timed_out'].includes(prevStatus);
      booking.offerExpiresAtIso = new Date(Date.now() + 180000).toISOString();
      booking.note = `Awaiting ${driver.name} acceptance`;

      recordStatusTransition(s, { ...booking, status: prevStatus }, 'pending', req.user, `Selected new driver ${driver.name} (${vehicle.id})`);
      notifyBooking(s, 'info', `New Ride Request ${booking.id} for ${driver.name}.`, booking.organizationId, 'driver', s.users.find(u => u.driverId === booking.driverId)?.id);
      return { booking };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('booking.updated', { booking: result.booking });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Driver Accepts Booking Request -> Validates No Overlapping Bookings -> Reserves Schedule -> Status becomes 'confirmed'
router.post('/:id/accept', requireAuth, requirePermission('trips.update.assigned'), async (req, res, next) => {
  try {
    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      if (!booking) return { status: 404, error: 'Booking not found.' };
      const targetDriverId = booking.selectedDriverId || booking.driverId;
      if (req.user.role === 'driver' && targetDriverId !== req.user.driverId) {
        return { status: 403, error: 'You can only accept ride requests assigned/selected for you.' };
      }
      if (booking.status !== 'pending') {
        return { status: 409, error: `Booking ${booking.id} is already ${booking.status}.` };
      }

      const driver = s.drivers.find(d => d.id === targetDriverId);
      if (!driver || driver.organizationId !== req.user.organizationId || !driver.online) {
        return { status: 400, error: 'Driver must be Online to accept booking requests.' };
      }

      // Rule: A driver cannot accept overlapping bookings
      const windowSlot = getBookingTimeWindow(booking);
      const conflict = findScheduleConflict(s.bookingSchedules || [], targetDriverId, windowSlot, booking.id);
      if (conflict) {
        return {
          status: 409,
          error: `Overlap blocked: Driver already has confirmed/active booking ${conflict.bookingId} during this time window.`,
        };
      }

      const unit = s.fleet.find(v => v.id === (booking.unit || driver?.unit));
      if (!unit) return { status: 404, error: 'Assigned vehicle not found.' };
      if (unit.organizationId !== booking.organizationId || unit.driverId !== driver.id ||
          (!booking.isScheduled && unit.tripId && unit.tripId !== booking.id) ||
          ['offline', 'maintenance', 'charging', 'low-battery'].includes(unit.status)) {
        return { status: 409, error: 'This EV is no longer available for pickup.' };
      }

      const nowIso = new Date().toISOString();
      if (!s.bookingResponses) s.bookingResponses = [];
      s.bookingResponses.unshift({
        id: `RSP-${booking.id}-${Date.now().toString(36).slice(-3)}`,
        organizationId: booking.organizationId,
        bookingId: booking.id,
        driverId: targetDriverId,
        response: 'accepted',
        reason: '',
        respondedAt: nowIso,
      });

      // Reserve driver and vehicle schedule slot
      if (!s.bookingSchedules) s.bookingSchedules = [];
      const existingSlotIdx = s.bookingSchedules.findIndex(sl => sl.bookingId === booking.id);
      const scheduleRecord = {
        id: `SCH-${booking.id}`,
        organizationId: booking.organizationId,
        bookingId: booking.id,
        driverId: targetDriverId,
        vehicleId: unit.id,
        scheduledStart: windowSlot.startIso,
        scheduledEnd: windowSlot.endIso,
        scheduleStatus: 'reserved',
      };
      if (existingSlotIdx >= 0) s.bookingSchedules[existingSlotIdx] = scheduleRecord;
      else s.bookingSchedules.unshift(scheduleRecord);

      // Record both 'accepted' and 'confirmed' in status history
      recordStatusTransition(s, booking, 'accepted', req.user, `${driver?.name || 'Driver'} accepted ride request`);
      booking.status = 'accepted';
      recordStatusTransition(s, booking, 'confirmed', req.user, 'Schedule slot reserved and ride confirmed');

      booking.status = 'confirmed';
      booking.stage = 'confirmed';
      booking.driverId = targetDriverId;
      booking.driver = driver?.name || booking.driver;
      booking.unit = unit.id;
      booking.vehicleModel = unit.model;
      booking.vehiclePlate = unit.plate;
      booking.driverResponse = 'accepted';
      booking.driverRespondedAtIso = nowIso;
      booking.offerExpiresAtIso = null;
      booking.acceptedAtIso = nowIso;
      booking.matchedAtIso = booking.matchedAtIso || nowIso;
      booking.note = booking.isScheduled
        ? `Confirmed for ${new Date(booking.scheduledAtIso).toLocaleString('en-PH')}`
        : `Confirmed by ${booking.driver}; ready to start pickup`;

      // Reserve vehicle immediately for non-scheduled trips
      if (!booking.isScheduled) {
        unit.status = 'assigned';
        unit.tripId = booking.id;
      }

      pushAudit(s, req.user, 'booking.accept_confirm', 'booking', booking.id, { unitId: unit.id, isScheduled: booking.isScheduled });
      notifyBooking(
        s,
        'success',
        `Ride Confirmed! ${booking.driver} (${unit.id} · ${unit.plate}) accepted booking ${booking.id}.`,
        booking.organizationId,
        'passenger',
        booking.passengerUserId,
      );
      notifyBooking(
        s,
        'info',
        `${booking.driver} accepted & confirmed ${booking.id}.`,
        booking.organizationId,
        'management',
      );
      return { booking, schedule: scheduleRecord };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('booking.updated', { booking: result.booking });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Driver Declines Booking Request -> Status becomes 'declined' -> Notifies Passenger & Admin
router.post('/:id/decline', requireAuth, requirePermission('trips.update.assigned'), async (req, res, next) => {
  try {
    const { reason = 'Driver unavailable for this request' } = req.body || {};
    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      if (!booking) return { status: 404, error: 'Booking not found.' };
      const targetDriverId = booking.selectedDriverId || booking.driverId;
      if (req.user.role === 'driver' && targetDriverId !== req.user.driverId) {
        return { status: 403, error: 'You can only decline requests addressed to you.' };
      }
      if (booking.status !== 'pending') {
        return { status: 409, error: 'Only pending ride requests can be declined.' };
      }

      const nowIso = new Date().toISOString();
      const unit = s.fleet.find(v => v.id === booking.unit);
      if (unit && unit.tripId === booking.id) {
        unit.status = unit.battery <= (s.rangePolicy.lowBatteryThresholdPct || 25) ? 'low-battery' : 'available';
        unit.tripId = null;
      }

      if (!s.bookingResponses) s.bookingResponses = [];
      s.bookingResponses.unshift({
        id: `RSP-${booking.id}-${Date.now().toString(36).slice(-3)}`,
        organizationId: booking.organizationId,
        bookingId: booking.id,
        driverId: targetDriverId,
        response: 'declined',
        reason: String(reason).trim(),
        respondedAt: nowIso,
      });

      recordStatusTransition(s, booking, 'declined', req.user, `Driver declined: ${String(reason).trim()}`);
      booking.status = 'declined';
      booking.stage = 'declined';
      booking.driverResponse = 'declined';
      booking.driverRespondedAtIso = nowIso;
      booking.offerExpiresAtIso = null;
      booking.note = `Declined by ${booking.driver || 'driver'}: ${String(reason).trim()}`;

      pushAudit(s, req.user, 'booking.decline', 'booking', booking.id, { driverId: targetDriverId, reason });
      notifyBooking(
        s,
        'alert',
        `${booking.driver || 'Selected driver'} declined booking ${booking.id}. Please choose another available driver.`,
        booking.organizationId,
        'passenger',
        booking.passengerUserId,
      );
      notifyBooking(
        s,
        'alert',
        `Driver declined ${booking.id} (${booking.driver || 'driver'}).`,
        booking.organizationId,
        'dispatch',
      );
      return { booking };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('booking.updated', { booking: result.booking });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Offer Response Timeout -> Releases unaccepted offer & returns booking to Dispatch Queue
router.post('/:id/timeout', requireAuth, async (req, res, next) => {
  try {
    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      if (!booking) return { status: 404, error: 'Booking not found.' };
      const isDispatch = roleHasPermission(req.user.role, 'dispatch.manage.own');
      const isParticipant = (req.user.role === 'passenger' && booking.passengerUserId === req.user.id)
        || (req.user.role === 'driver' && (booking.selectedDriverId || booking.driverId) === req.user.driverId);
      if (!isDispatch && !isParticipant) {
        return { status: 403, error: 'Not authorized to expire this booking offer.' };
      }
      if (!isDispatch && booking.offerExpiresAtIso && Date.now() < Date.parse(booking.offerExpiresAtIso)) {
        return { status: 409, error: 'Driver response deadline has not expired yet.' };
      }
      if (booking.status !== 'pending') {
        return { status: 409, error: `Only pending offers can time out (current: ${booking.status}).` };
      }

      const nowIso = new Date().toISOString();
      const targetDriverId = booking.selectedDriverId || booking.driverId;
      const unit = s.fleet.find(v => v.id === booking.unit);
      if (unit && unit.tripId === booking.id) {
        unit.status = unit.battery <= (s.rangePolicy.lowBatteryThresholdPct || 25) ? 'low-battery' : 'available';
        unit.tripId = null;
      }

      if (targetDriverId) {
        if (!s.bookingResponses) s.bookingResponses = [];
        s.bookingResponses.unshift({
          id: `RSP-${booking.id}-${Date.now().toString(36).slice(-3)}`,
          organizationId: booking.organizationId,
          bookingId: booking.id,
          driverId: targetDriverId,
          response: 'timed_out',
          reason: 'Response window elapsed',
          respondedAt: nowIso,
        });
      }

      recordStatusTransition(s, booking, 'timed_out', req.user, `Offer timed out (${booking.driver || 'driver'}) — returned to dispatch queue`);
      booking.status = 'timed_out';
      booking.stage = 'timed_out';
      booking.driverResponse = 'timed_out';
      booking.driverRespondedAtIso = nowIso;
      booking.offerExpiresAtIso = null;
      booking.note = 'Driver offer timed out — returned to dispatch queue for reassignment';

      pushAudit(s, req.user, 'booking.timeout', 'booking', booking.id, { previousDriverId: targetDriverId || null });
      notifyBooking(
        s,
        'alert',
        `Offer for ${booking.id} timed out and returned to Dispatch queue.`,
        booking.organizationId,
        'dispatch',
      );
      if (booking.passengerUserId) {
        notifyBooking(
          s,
          'alert',
          `Driver response timed out for ${booking.id}. Choose another driver or wait for Dispatch reassignment.`,
          booking.organizationId,
          'passenger',
          booking.passengerUserId,
        );
      }
      return { booking };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('booking.updated', { booking: result.booking });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Booking Cancellation
router.post('/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const { reason = 'Cancelled by user' } = req.body || {};
    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      if (!booking) return { status: 404, error: 'Booking not found.' };

      const isOwner = req.user.role === 'passenger' && (booking.passengerUserId === req.user.id);
      const isStaff = roleHasPermission(req.user.role, 'dispatch.manage.own');
      if (!isOwner && !isStaff) {
        return { status: 403, error: 'Not authorized to cancel this booking.' };
      }
      if (['completed', 'cancelled'].includes(booking.status)) {
        return { status: 409, error: `Cannot cancel a booking that is already ${booking.status}.` };
      }
      if (isOwner && ['arrived', 'in-progress'].includes(booking.status)) {
        return { status: 409, error: 'Cannot cancel once passenger trip is in progress. Contact dispatch.' };
      }

      if (booking.unit) {
        const unit = s.fleet.find(v => v.id === booking.unit);
        if (unit && unit.tripId === booking.id) {
          unit.status = unit.battery <= (s.rangePolicy.lowBatteryThresholdPct || 25) ? 'low-battery' : 'available';
          unit.tripId = null;
        }
      }
      for (const sl of s.bookingSchedules || []) {
        if (sl.bookingId === booking.id) sl.scheduleStatus = 'released';
      }

      recordStatusTransition(s, booking, 'cancelled', req.user, String(reason).trim() || 'Cancelled');
      booking.status = 'cancelled';
      booking.stage = 'cancelled';
      booking.note = String(reason).trim() || 'Cancelled';

      pushAudit(s, req.user, 'booking.cancel', 'booking', booking.id, { reason: booking.note });
      notifyBooking(s, 'alert', `Booking ${booking.id} was cancelled (${booking.note}).`, booking.organizationId, 'passenger', booking.passengerUserId);
      return { booking };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('booking.cancelled', { booking: result.booking });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// Unified Trip Stage Progression: confirmed -> driver-en-route -> arrived -> in-progress -> completed
router.post('/:id/stage', requireAuth, requirePermission('trips.update.assigned'), async (req, res, next) => {
  try {
    const prohibitedError = findProhibitedPaymentSecrets(req.body);
    if (prohibitedError) {
      return res.status(400).json({ error: prohibitedError });
    }
    const {
      stage,
      meterFare,
      authorizedDiscount = 0,
      discountReason = 'None',
      paymentMethod,
      cardBrand = null,
      cardLast4 = null,
      cardholderName = null,
      cardExpiry = null,
      gcashNumber = null,
      gcashAccountName = null,
      qrReceiptRef = '',
      driverReceiptVerified = false,
      offlineBuffered = false,
    } = req.body || {};

    if (!['driver-en-route', 'arrived', 'in-progress', 'completed'].includes(stage)) {
      return res.status(400).json({ error: 'Stage must be driver-en-route, arrived, in-progress, or completed.' });
    }

    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      if (!booking) return { status: 404, error: 'Booking not found.' };
      if (req.user.role === 'driver' && booking.driverId !== req.user.driverId) {
        return { status: 403, error: 'You can only update your own assigned trips.' };
      }

      const unit = s.fleet.find(v => v.id === booking.unit);
      const slot = (s.bookingSchedules || []).find(sl => sl.bookingId === booking.id);

      if (stage === 'driver-en-route') {
        const driver = s.drivers.find(d => d.id === booking.driverId);
        if (!driver || !driver.online || driver.suspended || driver.status === 'suspended') {
          pushAudit(s, req.user, 'booking.pre_pickup_exception', 'booking', booking.id, { reason: 'Driver offline or suspended' });
          return { status: 409, error: 'Pre-pickup shift check failed: Driver must be active and Online.' };
        }
        if (!unit || unit.organizationId !== booking.organizationId || unit.driverId !== booking.driverId ||
            (unit.tripId && unit.tripId !== booking.id) || ['offline', 'maintenance', 'charging', 'low-battery'].includes(unit.status)) {
          return { status: 409, error: 'Check vehicle assignment and availability before pickup.' };
        }
        if (booking.isScheduled && booking.rangeRequired && unit.rangeKm < booking.rangeRequired && !booking.note?.includes('override')) {
          pushAudit(s, req.user, 'booking.pre_pickup_exception', 'booking', booking.id, { reason: `EV range ${unit.rangeKm} km < ${booking.rangeRequired} km` });
          return { status: 409, error: `Pre-pickup EV Range Guard failed: ${unit.id} range (${unit.rangeKm} km) is below ${booking.rangeRequired} km required.` };
        }
        if (s.bookings.some(b => b.id !== booking.id && b.driverId === booking.driverId && ['driver-en-route','arrived','in-progress'].includes(b.status))) return { status: 409, error: 'Complete your active trip first.' };
        if (!['confirmed', 'accepted'].includes(booking.status)) {
          return { status: 409, error: 'Booking must be confirmed before going en route.' };
        }
        recordStatusTransition(s, booking, 'driver-en-route', req.user, 'Driver going to pickup');
        booking.status = 'driver-en-route';
        booking.stage = 'driver-en-route';
        if (unit) {
          unit.status = 'on-trip';
          unit.tripId = booking.id;
        }
        if (slot) slot.scheduleStatus = 'active';
        notifyBooking(s, 'info', `${booking.driver} (${booking.unit}) is now en route to pickup for ${booking.id}.`, booking.organizationId, 'passenger', booking.passengerUserId);
        pushAudit(s, req.user, 'booking.driver_en_route', 'booking', booking.id, {});
        return { booking };
      }

      if (stage === 'arrived') {
        if (booking.status !== 'driver-en-route') {
          return { status: 409, error: 'Driver must be en route before marking Arrived.' };
        }
        recordStatusTransition(s, booking, 'arrived', req.user, 'Driver reached pickup location');
        booking.status = 'arrived';
        booking.stage = 'arrived';
        booking.pickedUpAtIso = new Date().toISOString();
        notifyBooking(s, 'info', `${booking.driver} (${booking.unit}) has arrived at pickup for ${booking.id}.`, booking.organizationId, 'passenger', booking.passengerUserId);
        pushAudit(s, req.user, 'booking.arrived', 'booking', booking.id, {});
        return { booking };
      }

      if (stage === 'in-progress') {
        if (booking.status !== 'arrived') {
          return { status: 409, error: 'Mark Arrived at pickup before starting trip.' };
        }
        recordStatusTransition(s, booking, 'in-progress', req.user, 'Passenger trip started');
        booking.status = 'in-progress';
        booking.stage = 'in-progress';
        booking.tripStartedAtIso = new Date().toISOString();
        booking.offlineBuffered = booking.offlineBuffered || Boolean(offlineBuffered);
        pushAudit(s, req.user, 'booking.start_trip', 'booking', booking.id, {});
        return { booking };
      }

      // Stage: completed
      const existingTx = s.ledger.find(tx => tx.trip === booking.id);
      if (booking.status === 'completed') {
        if (!existingTx) return { status: 409, error: 'Missing payment record. Contact finance before collecting again.' };
        const { checkoutUrlEnc: _url, ...payment } = existingTx;
        return { booking: presentBookingForClient(booking), payment, deduplicated: true };
      }
      if (booking.status !== 'in-progress') {
        return { status: 409, error: 'Trip must be In Progress before completion and settlement.' };
      }

      if (existingTx) return { status: 409, error: 'A payment already exists. Contact finance before collecting again.' };
      const finalPayment = paymentMethod || booking.payment || 'Cash';
      if (!SUPPORTED_PAYMENT_METHODS.includes(finalPayment)) {
        return { status: 400, error: 'Payment method must be Cash, Debit Card, Credit Card, GCash, or QR Ph.' };
      }
      const online = booking.channel === 'app' && booking.passengerUserId && onlineMethods.includes(booking.payment) && checkoutEnabled(s.governance);
      if (online && finalPayment !== booking.payment) return { status: 409, error: 'Use the passenger’s selected checkout method.' };
      if (!online && driverReceiptVerified !== true) return { status: 400, error: 'Confirm receipt of payment first.' };
      const receipt = cleanText(qrReceiptRef, 64);
      if (!online && finalPayment !== 'Cash') {
        if (!/^[a-z0-9-]{4,64}$/i.test(receipt)) return { status: 400, error: 'Enter a valid merchant receipt reference.' };
        if (s.ledger.some(t => t.organizationId === booking.organizationId && t.receiptRef?.toLowerCase() === receipt.toLowerCase())) return { status: 409, error: 'This receipt was already used.' };
      }
      const parsedFare = typeof meterFare === 'boolean' || typeof meterFare === 'object' ? NaN : Number(meterFare);
      if (!Number.isSafeInteger(parsedFare) || parsedFare <= 0 || parsedFare > 50000) {
        return { status: 400, error: 'Final meter fare must be between ₱1 and ₱50,000.' };
      }
      const cardMeta = validateAndNormalizePayment({
        payment: finalPayment,
        cardBrand: cardBrand ?? booking.cardBrand,
        cardLast4: cardLast4 ?? booking.cardLast4,
        cardholderName: cardholderName ?? decryptSensitiveValue(booking.cardholderNameEnc) ?? booking.cardholderName,
        cardExpiry: cardExpiry ?? decryptSensitiveValue(booking.cardExpiryEnc) ?? booking.cardExpiry,
        gcashNumber: gcashNumber ?? decryptSensitiveValue(booking.gcashPhoneEnc) ?? booking.gcashPhoneMasked,
        gcashAccountName: gcashAccountName ?? decryptSensitiveValue(booking.cardholderNameEnc) ?? booking.cardholderName,
        requireStrictDetails: false,
      });
      if (cardMeta.error) return { status: 400, error: cardMeta.error };

      if (['Senior Citizen (20%)', 'PWD (20%)', 'Student (20%)'].includes(discountReason)
          && Number(authorizedDiscount) && Number(authorizedDiscount) !== Math.round(parsedFare * 0.2)) {
        return { status: 400, error: 'Discount does not match the selected rate.' };
      }
      const settled = computeSettlementAmounts(parsedFare, authorizedDiscount, cleanText(discountReason, 60));
      if (settled.finalFare === 0) return { status: 400, error: 'Discount must be less than the fare.' };
      if (settled.error) return { status: 400, error: settled.error };

      recordStatusTransition(s, booking, 'completed', req.user, `Trip completed · ₱${settled.finalFare} (${finalPayment})`);
      booking.status = 'completed';
      booking.stage = 'completed';
      booking.meterFare = settled.meterFare;
      booking.discount = settled.authorizedDiscount;
      booking.discountReason = settled.discountReason;
      booking.fare = settled.finalFare;
      booking.payment = finalPayment;
      booking.cardBrand = cardMeta.cardBrand;
      booking.cardLast4 = cardMeta.cardLast4;
      booking.cardholderNameEnc = encryptSensitiveValue(cardMeta.cardholderName);
      booking.cardExpiryEnc = encryptSensitiveValue(cardMeta.cardExpiry);
      booking.gcashPhoneEnc = encryptSensitiveValue(cardMeta.gcashPhoneMasked);
      booking.completedAtIso = new Date().toISOString();

      booking.offlineBuffered = booking.offlineBuffered || Boolean(offlineBuffered);
      if (slot) slot.scheduleStatus = 'completed';

      const nextTx = Math.max(901, ...s.ledger.map(item => Number(String(item.id).replace('TX-', '')) || 0)) + 1;
      const isDigitalOrCard = finalPayment !== 'Cash';
      const safeRef = online ? null : isDigitalOrCard ? receipt : 'CASH-' + booking.id;
      const resolvedMethod = online ? finalPayment : formatMethodForLedger(finalPayment, cardMeta);
      const tx = {
        id: `TX-${nextTx}`,
        organizationId: booking.organizationId,
        trip: booking.id,
        driverId: booking.driverId,
        driver: booking.driver || 'BUKTRAMCO driver',
        amount: settled.finalFare,
        meterFare: settled.meterFare,
        discount: settled.authorizedDiscount,
        method: resolvedMethod,
        cardBrand: cardMeta.cardBrand,
        cardLast4: cardMeta.cardLast4,
        paymentPhase: online ? 'phase2_gateway' : 'phase1_manual',
        receiptRef: safeRef,
        driverReceiptVerified: !online && driverReceiptVerified === true,
        status: isDigitalOrCard ? 'pending-verify' : 'reconciled',
        verifiedBy: isDigitalOrCard ? null : req.user.fullName,
        verifiedAt: isDigitalOrCard ? null : booking.completedAtIso,
        time: new Date().toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
      };
      tx.integritySig = signTransactionIntegrity(tx);
      s.ledger.unshift(tx);

      if (unit) {
        const nextBattery = Math.max(8, unit.battery - Math.max(2, Math.round(booking.distanceKm / 4)));
        unit.battery = nextBattery;
        unit.rangeKm = Math.max(10, unit.rangeKm - booking.distanceKm);
        unit.tripId = null;
        unit.location = booking.dropoff;
        unit.status = nextBattery <= (s.rangePolicy.lowBatteryThresholdPct || 25) ? 'low-battery' : 'available';
      }

      const driver = s.drivers.find(d => d.id === booking.driverId);
      if (driver) {
        driver.tripsToday += 1;
        driver.earnings += settled.finalFare;
      }

      pushAudit(s, req.user, 'booking.complete_settle', 'booking', booking.id, {
        meterFare: settled.meterFare,
        discount: settled.authorizedDiscount,
        finalFare: settled.finalFare,
        paymentMethod: finalPayment,
      });
      notifyBooking(s, 'success', `${booking.id} completed (₱${settled.finalFare} via ${finalPayment}).`, booking.organizationId, 'passenger', booking.passengerUserId);
      return { booking: presentBookingForClient(booking), payment: tx };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('booking.updated', { booking: result.booking, payment: result.payment });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/feedback', requireAuth, requirePermission('feedback.create.own'), async (req, res, next) => {
  try {
    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
    }
    const result = await updateState(s => {
      const booking = s.bookings.find(b => b.id === req.params.id && b.organizationId === req.user.organizationId);
      if (!booking) return { status: 404, error: 'Booking not found.' };
      if (req.user.role === 'passenger' && booking.passengerUserId !== req.user.id) {
        return { status: 403, error: 'You can only rate your own ride.' };
      }
      if (booking.status !== 'completed') return { status: 409, error: 'Only completed trips can be rated.' };
      if (booking.feedback) return { status: 409, error: 'You already rated this trip.' };
      if (comment.length > 500) return { status: 400, error: 'Keep feedback within 500 characters.' };
      booking.feedback = { rating, comment, submittedAt: new Date().toISOString() };
      pushAudit(s, req.user, 'booking.feedback', 'booking', booking.id, { rating });
      return { booking };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    if (result.booking) result.booking = presentBookingForClient(result.booking);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
