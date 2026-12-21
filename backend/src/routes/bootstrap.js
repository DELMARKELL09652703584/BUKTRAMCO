import { visibleTo, notificationFor } from '../services/notificationService.js';
import { checkoutEnabled } from '../services/paymongo.js';
import { Router } from 'express';
import { ROLE_PERMISSIONS } from '../config/permissions.js';
import { requireAuth } from '../middleware/auth.js';
import { cacheStats } from '../services/cacheService.js';
import { getIntegrationStatus } from '../services/otpDelivery.js';
import { haversineKm, resolveCoordinates } from '../services/geoService.js';
import { presentSavedCard } from '../services/paymentCrypto.js';
import { computePilotMetrics } from '../services/pilotMetrics.js';
import { getStorageMode } from '../services/store.js';
import { getWebSocketStats } from '../services/wsHub.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const state = req.authState;
    const { role, id: userId, driverId, organizationId } = req.user;

    const orgFleet = state.fleet.filter(v => v.organizationId === organizationId && (role !== 'driver' || v.driverId === driverId));
    const orgDrivers = state.drivers.filter(d => d.organizationId === organizationId && (role !== 'driver' || d.id === driverId));

    const formatPublicBooking = b => {
      const { cardholderNameEnc: _name, cardExpiryEnc: _expiry, gcashPhoneEnc: _phone, ...rest } = b;
      return {
        ...rest,
        cardholderName: null,
        cardExpiry: null,
        gcashPhoneMasked: null,
      };
    };

    const orgBookings = state.bookings
      .filter(b => b.organizationId === organizationId)
      .map(formatPublicBooking);
    const orgLedger = state.ledger.filter(l => l.organizationId === organizationId);
    const orgRemittances = state.remittances.filter(r => r.organizationId === organizationId);
    const orgAreas = state.serviceAreas.filter(a => a.organizationId === organizationId);
    const orgStations = state.chargingStations.filter(s => s.organizationId === organizationId);
    const orgSessions = state.chargingSessions.filter(s => s.organizationId === organizationId && (role !== 'driver' || s.driverId === driverId));
    const orgDowntime = state.downtimeRecords.filter(d => d.organizationId === organizationId && (role !== 'driver' || orgFleet.some(v => v.id === d.vehicleId)));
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
    const orgSupportTickets = (state.supportTickets || []).filter(t => t.organizationId === organizationId);

    let scopedBookings = [];
    let scopedLedger = [];
    let scopedRemittances = [];
    let scopedAuditLogs = [];
    let scopedOrganizations = [];
    let scopedUsers = [];
    let scopedSchedules = orgSchedules;
    let scopedStatusHistory = orgStatusHistory;
    let scopedResponses = orgResponses;
    let scopedAssignments = orgAssignments;
    let scopedSupportTickets = [];

    if (role === 'passenger') {
      scopedBookings = orgBookings.filter(b => b.passengerUserId === userId);
      const tripIds = new Set(scopedBookings.map(b => b.id));
      scopedLedger = orgLedger.filter(tx => tripIds.has(tx.trip));
      scopedSchedules = orgSchedules.filter(s => tripIds.has(s.bookingId));
      scopedStatusHistory = orgStatusHistory.filter(h => tripIds.has(h.bookingId));
      scopedResponses = orgResponses.filter(r => tripIds.has(r.bookingId));
      scopedAssignments = orgAssignments.filter(a => tripIds.has(a.bookingId));
      scopedSupportTickets = orgSupportTickets.filter(t => t.requesterUserId === userId);
    } else if (role === 'driver') {
      scopedBookings = orgBookings.filter(b => b.driverId === driverId || b.selectedDriverId === driverId);
      const tripIds = new Set(scopedBookings.map(b => b.id));
      scopedLedger = orgLedger.filter(tx => tx.driverId === driverId);
      scopedRemittances = orgRemittances.filter(r => r.driverId === driverId);
      scopedSchedules = orgSchedules.filter(s => s.driverId === driverId);
      scopedStatusHistory = orgStatusHistory.filter(h => tripIds.has(h.bookingId));
      scopedResponses = orgResponses.filter(r => r.driverId === driverId);
      scopedAssignments = orgAssignments.filter(a => a.driverId === driverId);
      scopedSupportTickets = orgSupportTickets.filter(t => t.requesterUserId === userId);
    } else if (role === 'super_admin') {
      // SA: technical system/user/audit administration only (no financial transactions/remittances)
      scopedSchedules = [];
      scopedStatusHistory = [];
      scopedResponses = [];
      scopedAssignments = [];
      scopedAuditLogs = state.auditLogs;
      scopedOrganizations = state.organizations;
      scopedUsers = state.users.map(({ passwordHash: _p, ...safe }) => safe);
    } else if (role === 'cooperative_admin') {
      scopedBookings = orgBookings;
      scopedLedger = orgLedger;
      scopedRemittances = orgRemittances;
      scopedAuditLogs = state.auditLogs.filter(a => a.organizationId === organizationId);
      scopedOrganizations = state.organizations.filter(o => o.id === organizationId);
      scopedUsers = state.users
        .filter(u => u.organizationId === organizationId)
        .map(({ passwordHash: _p, ...safe }) => safe);
      scopedSupportTickets = orgSupportTickets;
    } else if (role === 'executive_management') {
      // EX: strictly read-only executive oversight across operations & finances
      scopedBookings = orgBookings;
      scopedLedger = orgLedger;
      scopedRemittances = orgRemittances;
    } else if (role === 'operations_manager' || role === 'management') {
      scopedBookings = orgBookings;
      scopedUsers = state.users
        .filter(u => u.organizationId === organizationId && u.role === 'driver')
        .map(({ passwordHash: _p, ...safe }) => safe);
      scopedSupportTickets = orgSupportTickets;
    } else if (role === 'finance') {
      scopedBookings = orgBookings;
      scopedLedger = orgLedger;
      scopedRemittances = orgRemittances;
      scopedAuditLogs = state.auditLogs.filter(a =>
        a.organizationId === organizationId
        && (
          ['payment', 'remittance', 'governance_settings'].includes(a.entityType)
          || String(a.action).startsWith('payment.')
          || String(a.action).startsWith('remittance.')
        ),
      );
    } else if (role === 'dispatch' || role === 'customer_support') {
      scopedBookings = orgBookings;
      scopedSupportTickets = orgSupportTickets;
      if (role === 'customer_support') {
        scopedLedger = orgLedger;
        scopedUsers = state.users
          .filter(u => u.organizationId === organizationId && u.role === 'passenger')
          .map(({ passwordHash: _p, ...safe }) => safe);
      }
    } else if (role === 'fleet_officer') {
      scopedBookings = orgBookings;
    }

    const scopedNotifications = state.notifications.filter(n => visibleTo(n, req.user))
      .map(n => notificationFor(n, req.user));
    const tracked = new Set();
    if (role === 'passenger') {
      for (const ride of scopedBookings) {
        if (!['accepted', 'confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(ride.status)) continue;
        // Confirming a future ride does not grant access to the driver's current route.
        if (ride.isScheduled && ['accepted', 'confirmed'].includes(ride.status)) continue;
        const unit = orgFleet.find(v => v.id === ride.unit && v.driverId === ride.driverId && v.tripId === ride.id);
        if (!unit) continue;
        tracked.add(unit.id);
        if (['arrived', 'in-progress'].includes(ride.status) || !unit.currentLat || !unit.currentLng) continue;
        const pickup = resolveCoordinates(ride.pickup);
        const km = haversineKm(unit.currentLat, unit.currentLng, pickup.lat, pickup.lng);
        // Use the same approximate minutes per kilometre as the driver selection quote.
        ride.pickupEtaMin = Math.max(2, Math.round(km * 2.4));
      }
    }

    const isMobile = role === 'driver' || role === 'passenger';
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
      integrations: { ...getIntegrationStatus(), hostedCheckout: checkoutEnabled(state.governance) },
      user: req.user,
      stats: isMobile ? {} : {
        activeFleet,
        totalFleet: orgFleet.length,
        available,
        activeBookings,
        completedCount: completed.length,
        recordedFares,
        needsAttention,
      },
      fleet: role === 'passenger'
        ? orgFleet.filter(v => tracked.has(v.id) || v.status === 'available').map(v => {
          const { id, model, status, zone, battery, rangeKm } = v;
          const publicUnit = { id, model, status, zone, battery, rangeKm };
          if (tracked.has(id)) {
            const { plate, lat, lng, location, currentLat, currentLng } = v;
            return { ...publicUnit, plate, lat, lng, location, currentLat, currentLng };
          }
          // Show nearby availability without exposing unassigned vehicles' precise GPS.
          return { ...publicUnit, location: zone, lat: Math.round(v.lat / 5) * 5, lng: Math.round(v.lng / 5) * 5 };
        })
        : role === 'super_admin' || role === 'finance'
          ? []
          : orgFleet,
      drivers: role === 'passenger'
        ? driverRoster.map(({ id, name, unit, online, rating, badgeLabel, avatarColor, status, battery, rangeKm, vehicleModel, plate, availableFrom, availableUntil }) => ({
          id, name, unit, online, rating, badgeLabel, avatarColor, status, battery, rangeKm, vehicleModel, plate, availableFrom, availableUntil,
        }))
        : role === 'super_admin' || role === 'finance' || role === 'customer_support'
          ? []
          : driverRoster,
      bookings: scopedBookings,
      bookingSchedules: scopedSchedules,
      driverAssignments: scopedAssignments,
      bookingResponses: scopedResponses,
      bookingStatusHistory: scopedStatusHistory,
      ledger: scopedLedger.map(({ checkoutUrlEnc: _url, ...item }) => item),
      remittances: scopedRemittances,
      serviceAreas: orgAreas,
      discountPolicies: orgDiscounts,
      chargingStations: orgStations,
      chargingSessions: ['cooperative_admin', 'executive_management', 'operations_manager', 'management', 'dispatch', 'fleet_officer', 'driver'].includes(role) ? orgSessions : [],
      downtimeRecords: ['cooperative_admin', 'executive_management', 'operations_manager', 'management', 'dispatch', 'fleet_officer', 'driver'].includes(role) ? orgDowntime : [],
      gpsLogs: ['cooperative_admin', 'executive_management', 'operations_manager', 'management', 'dispatch', 'fleet_officer'].includes(role) ? (state.gpsLogs || []).slice(0, 30) : [],
      supportTickets: scopedSupportTickets,
      refunds: ['cooperative_admin', 'executive_management', 'finance'].includes(role)
        ? (state.refunds || []).filter(r => r.organizationId === organizationId)
        : [],
      chargingExpenses: ['cooperative_admin', 'executive_management', 'finance'].includes(role)
        ? (state.chargingExpenses || []).filter(c => c.organizationId === organizationId)
        : [],
      savedPlaces: role === 'passenger'
        ? (state.savedPlaces || []).filter(p => p.userId === userId)
        : [],
      savedCards: role === 'passenger'
        ? (state.savedCards || []).filter(c => c.userId === userId).map(presentSavedCard)
        : [],
      licensing: ['super_admin', 'cooperative_admin'].includes(role) ? (state.licensing || null) : null,
      rangePolicy: state.rangePolicy,
      governance: state.governance,
      notifications: scopedNotifications,
      activity: isMobile ? [] : state.activity,
      pilotMetrics: isMobile ? null : computePilotMetrics(orgBookings, orgLedger, orgFleet),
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
