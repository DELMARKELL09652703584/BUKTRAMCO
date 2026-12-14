import { Router } from 'express';
import { ROLE_PERMISSIONS } from '../config/permissions.js';
import { requireAuth } from '../middleware/auth.js';
import { cacheStats } from '../services/cacheService.js';
import { computePilotMetrics } from '../services/pilotMetrics.js';
import { getStorageMode, readState } from '../services/store.js';
import { getWebSocketStats } from '../services/wsHub.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    const { role, id: userId, fullName, driverId, organizationId } = req.user;

    const orgFleet = state.fleet.filter(v => v.organizationId === organizationId);
    const orgDrivers = state.drivers.filter(d => d.organizationId === organizationId);
    const orgBookings = state.bookings.filter(b => b.organizationId === organizationId);
    const orgLedger = state.ledger.filter(l => l.organizationId === organizationId);
    const orgRemittances = state.remittances.filter(r => r.organizationId === organizationId);
    const orgAreas = state.serviceAreas.filter(a => a.organizationId === organizationId);
    const orgStations = state.chargingStations.filter(s => s.organizationId === organizationId);
    const orgSessions = state.chargingSessions.filter(s => s.organizationId === organizationId);
    const orgDowntime = state.downtimeRecords.filter(d => d.organizationId === organizationId);
    const orgDiscounts = (state.discountPolicies || []).filter(d => d.organizationId === organizationId);

    const driverRoster = orgDrivers.map(d => {
      const unit = orgFleet.find(v => v.id === d.unit);
      return unit
        ? { ...d, status: unit.status, battery: unit.battery, rangeKm: unit.rangeKm, vehicleModel: unit.model, plate: unit.plate, location: unit.location }
        : d;
    });

    const orgSchedules = (state.bookingSchedules || []).filter(s => s.organizationId === organizationId);
    const orgResponses = (state.bookingResponses || []).filter(r => r.organizationId === organizationId);
    const orgAssignments = (state.driverAssignments || []).filter(a => a.organizationId === organizationId);
    const orgStatusHistory = (state.bookingStatusHistory || []).filter(h => h.organizationId === organizationId);

    let scopedBookings = orgBookings;
    let scopedLedger = orgLedger;
    let scopedRemittances = [];
    let scopedAuditLogs = [];
    let scopedOrganizations = [];
    let scopedUsers = [];
    let scopedSchedules = orgSchedules;
    let scopedStatusHistory = orgStatusHistory;
    let scopedResponses = orgResponses;
    let scopedAssignments = orgAssignments;

    if (role === 'passenger') {
      scopedBookings = orgBookings.filter(b => b.passengerUserId === userId || b.passenger === fullName);
      const tripIds = new Set(scopedBookings.map(b => b.id));
      scopedLedger = orgLedger.filter(tx => tripIds.has(tx.trip));
      scopedSchedules = orgSchedules.filter(s => tripIds.has(s.bookingId));
      scopedStatusHistory = orgStatusHistory.filter(h => tripIds.has(h.bookingId));
      scopedResponses = orgResponses.filter(r => tripIds.has(r.bookingId));
      scopedAssignments = orgAssignments.filter(a => tripIds.has(a.bookingId));
    } else if (role === 'driver') {
      scopedBookings = orgBookings.filter(b => b.driverId === driverId || b.selectedDriverId === driverId);
      const tripIds = new Set(scopedBookings.map(b => b.id));
      scopedLedger = orgLedger.filter(tx => tx.driverId === driverId);
      scopedRemittances = orgRemittances.filter(r => r.driverId === driverId);
      scopedSchedules = orgSchedules.filter(s => s.driverId === driverId);
      scopedStatusHistory = orgStatusHistory.filter(h => tripIds.has(h.bookingId));
      scopedResponses = orgResponses.filter(r => r.driverId === driverId);
      scopedAssignments = orgAssignments.filter(a => a.driverId === driverId);
    } else if (role === 'dispatch') {
      scopedLedger = [];
    } else if (role === 'finance') {
      scopedRemittances = orgRemittances;
    } else if (role === 'management') {
      scopedRemittances = orgRemittances;
      scopedAuditLogs = state.auditLogs.filter(a => a.organizationId === organizationId);
      scopedUsers = state.users
        .filter(u => u.organizationId === organizationId)
        .map(({ passwordHash: _p, ...safe }) => safe);
    } else if (role === 'super_admin') {
      scopedRemittances = orgRemittances;
      scopedAuditLogs = state.auditLogs;
      scopedOrganizations = state.organizations;
      scopedUsers = state.users.map(({ passwordHash: _p, ...safe }) => safe);
    }

    const scopedNotifications = state.notifications.filter(n =>
      n.organizationId === organizationId
      && (n.targetRole === 'all' || n.targetRole === role || (n.targetUserId && n.targetUserId === userId)),
    );

    const activeFleet = orgFleet.filter(v => v.status !== 'offline').length;
    const available = orgFleet.filter(v => v.status === 'available').length;
    const activeBookings = orgBookings.filter(b => ['pending', 'accepted', 'confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status)).length;
    const completed = orgBookings.filter(b => b.status === 'completed');
    const recordedFares = completed.reduce((s, b) => s + Number(b.fare || 0), 0);
    const needsAttention = orgFleet.filter(v => v.battery <= (state.rangePolicy.lowBatteryThresholdPct || 25) || v.status === 'charging' || v.status === 'maintenance').length;

    res.json({
      storageMode: getStorageMode(),
      wsStats: getWebSocketStats(),
      cacheStats: cacheStats(),
      user: req.user,
      stats: {
        activeFleet,
        totalFleet: orgFleet.length,
        available,
        activeBookings,
        completedCount: completed.length,
        recordedFares,
        needsAttention,
      },
      fleet: role === 'passenger'
        ? orgFleet.map(({ id, model, plate, status, zone, lat, lng, location, battery, rangeKm }) => ({ id, model, plate, status, zone, lat, lng, location, battery, rangeKm }))
        : orgFleet,
      drivers: role === 'passenger'
        ? driverRoster.map(({ id, name, unit, online, rating, badgeLabel, avatarColor, status, battery, rangeKm, vehicleModel, plate, location, availableFrom, availableUntil }) => ({
          id, name, unit, online, rating, badgeLabel, avatarColor, status, battery, rangeKm, vehicleModel, plate, location, availableFrom, availableUntil,
        }))
        : driverRoster,
      bookings: scopedBookings,
      bookingSchedules: scopedSchedules,
      driverAssignments: scopedAssignments,
      bookingResponses: scopedResponses,
      bookingStatusHistory: scopedStatusHistory,
      ledger: scopedLedger,
      remittances: scopedRemittances,
      serviceAreas: orgAreas,
      discountPolicies: orgDiscounts,
      chargingStations: orgStations,
      chargingSessions: role === 'passenger' ? [] : orgSessions,
      downtimeRecords: role === 'passenger' ? [] : orgDowntime,
      gpsLogs: role === 'passenger' ? [] : (state.gpsLogs || []).slice(0, 30),
      rangePolicy: state.rangePolicy,
      governance: state.governance,
      notifications: scopedNotifications,
      activity: state.activity,
      pilotMetrics: computePilotMetrics(orgBookings, orgLedger, orgFleet),
      auditLogs: scopedAuditLogs,
      organizations: scopedOrganizations,
      users: scopedUsers,
      rolePermissions: ROLE_PERMISSIONS,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
