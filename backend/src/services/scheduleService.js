import { computeRequiredRangeKm } from './rangeGuard.js';

const SLOT_BUFFER_MINUTES = 45;

export function getBookingTimeWindow(booking) {
  const startIso = booking.scheduledAtIso || booking.requestedAtIso || new Date().toISOString();
  const startMs = new Date(startIso).getTime();
  const durationMin = Math.max(SLOT_BUFFER_MINUTES, Math.round(Number(booking.distanceKm || 5) * 3));
  const endMs = startMs + durationMin * 60000;
  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
    startMs,
    endMs,
  };
}

export function findScheduleConflict(bookingSchedules = [], driverId, candidateWindow, excludeBookingId = null) {
  return bookingSchedules.find(slot => {
    if (slot.driverId !== driverId) return false;
    if (excludeBookingId && slot.bookingId === excludeBookingId) return false;
    if (!['reserved', 'active'].includes(slot.scheduleStatus)) return false;
    const sStart = new Date(slot.scheduledStart).getTime();
    const sEnd = new Date(slot.scheduledEnd).getTime();
    return sStart < candidateWindow.endMs && candidateWindow.startMs < sEnd;
  }) || null;
}

export function evaluateDriverSelection(driver, vehicle, bookingParams, state) {
  const { distanceKm = 8, scheduledAtIso = null, excludeBookingId = null } = bookingParams;
  const requiredRangeKm = computeRequiredRangeKm(distanceKm, state.rangePolicy);

  if (!driver) {
    return { eligible: false, requiredRangeKm, reason: 'Driver not found' };
  }
  if (driver.suspended || driver.status === 'suspended') {
    return { eligible: false, requiredRangeKm, reason: 'Driver account is suspended' };
  }
  const nowDayMs = Date.now();
  if (driver.accreditationExpiry && Number.isFinite(Date.parse(driver.accreditationExpiry))
      && Date.parse(`${driver.accreditationExpiry}T23:59:59+08:00`) < nowDayMs) {
    return { eligible: false, requiredRangeKm, reason: 'Driver accreditation expired' };
  }
  if (driver.licenseExpiry && Number.isFinite(Date.parse(driver.licenseExpiry))
      && Date.parse(`${driver.licenseExpiry}T23:59:59+08:00`) < nowDayMs) {
    return { eligible: false, requiredRangeKm, reason: 'Driver license expired' };
  }
  if (!driver.online) {
    return { eligible: false, requiredRangeKm, reason: 'Driver is offline' };
  }
  if (!vehicle) {
    return { eligible: false, requiredRangeKm, reason: 'No EV unit assigned' };
  }
  if (['offline', 'maintenance', 'charging'].includes(vehicle.status)) {
    return { eligible: false, requiredRangeKm, reason: `Unit ${vehicle.id} is ${vehicle.status}` };
  }
  if (!scheduledAtIso && vehicle.status !== 'available') {
    return { eligible: false, requiredRangeKm, reason: `Unit ${vehicle.id} is currently ${vehicle.status}` };
  }
  if (vehicle.rangeKm < requiredRangeKm) {
    return { eligible: false, requiredRangeKm, reason: `EV range ${vehicle.rangeKm} km < ${requiredRangeKm} km required` };
  }

  const candidateWindow = getBookingTimeWindow({
    scheduledAtIso,
    requestedAtIso: new Date().toISOString(),
    distanceKm,
  });
  const conflict = findScheduleConflict(state.bookingSchedules || [], driver.id, candidateWindow, excludeBookingId);
  if (conflict) {
    return {
      eligible: false,
      requiredRangeKm,
      conflict,
      reason: `Schedule conflict with ${conflict.bookingId}`,
    };
  }

  return {
    eligible: true,
    requiredRangeKm,
    conflict: null,
    reason: 'Available & EV Range Guard verified',
  };
}

export function recordStatusTransition(state, booking, toStatus, actor, note = '') {
  if (!state.bookingStatusHistory) state.bookingStatusHistory = [];
  const fromStatus = booking.status || null;
  state.bookingStatusHistory.unshift({
    id: `BSH-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    organizationId: booking.organizationId || 'ORG-001',
    bookingId: booking.id,
    fromStatus,
    toStatus,
    changedByUserId: actor?.id || null,
    changedByRole: actor?.role || 'system',
    note,
    changedAt: new Date().toISOString(),
  });
  if (state.bookingStatusHistory.length > 300) state.bookingStatusHistory.length = 300;
}
