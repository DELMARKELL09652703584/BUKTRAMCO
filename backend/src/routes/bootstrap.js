import { Router } from 'express';
import { ROLE_PERMISSIONS } from '../config/permissions.js';
import { requireAuth } from '../middleware/auth.js';
import { cacheStats } from '../services/cacheService.js';
import { getIntegrationStatus } from '../services/otpDelivery.js';
import { decryptSensitiveValue } from '../services/paymentCrypto.js';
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

    const formatPublicBooking = b => {
      const { cardholderNameEnc, cardExpiryEnc, gcashPhoneEnc, ...rest } = b;
      return {
        ...rest,
        cardholderName: decryptSensitiveValue(cardholderNameEnc) ?? b.cardholderName ?? null,
        cardExpiry: decryptSensitiveValue(cardExpiryEnc) ?? b.cardExpiry ?? null,
        gcashPhoneMasked: decryptSensitiveValue(gcashPhoneEnc) ?? b.gcashPhoneMasked ?? null,
      };
    };

    const presentCard = c => ({
      id: c.id,
      userId: c.userId,
      cardType: c.cardType,
      cardBrand: c.cardBrand,
      cardLast4: c.cardLast4,
      cardholderName: decryptSensitiveValue(c.cardholderNameEnc) ?? c.cardholderName ?? null,
      cardExpiry: decryptSensitiveValue(c.cardExpiryEnc) ?? c.cardExpiry ?? null,
      gcashPhoneMasked: decryptSensitiveValue(c.gcashPhoneEnc) ?? c.gcashPhoneMasked ?? null,
      label: c.label,
      isDefault: Boolean(c.isDefault),
    });

    const orgBookings = state.bookings
      .filter(b => b.organizationId === organizationId)
      .map(formatPublicBooking);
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
      scopedBookings = orgBookings.filter(b => b.passengerUserId === userId || b.passenger === fullName);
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
      integrations: getIntegrationStatus(),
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
        : role === 'super_admin' || role === 'finance'
          ? []
          : orgFleet,
      drivers: role === 'passenger'
        ? driverRoster.map(({ id, name, unit, online, rating, badgeLabel, avatarColor, status, battery, rangeKm, vehicleModel, plate, location, availableFrom, availableUntil }) => ({
          id, name, unit, online, rating, badgeLabel, avatarColor, status, battery, rangeKm, vehicleModel, plate, location, availableFrom, availableUntil,
        }))
        : role === 'super_admin' || role === 'finance' || role === 'customer_support'
          ? []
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
        ? (state.savedCards || []).filter(c => c.userId === userId).map(presentCard)
        : [],
      licensing: ['super_admin', 'cooperative_admin'].includes(role) ? (state.licensing || null) : null,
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
