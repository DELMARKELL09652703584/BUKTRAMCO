import { checkoutEnabled, onlineMethods, openCheckout, validSignature, verifySettlement } from '../services/paymongo.js';
import { broadcastEvent } from '../services/wsHub.js';
import { Router } from 'express';
import { env } from '../config/env.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { cleanText, findProhibitedPaymentSecrets, signTransactionIntegrity, transactionMatches } from '../services/paymentCrypto.js';
import { pushAudit, pushNotification, readState, updateState } from '../services/store.js';

const router = Router();

router.get('/', requireAuth, requirePermission('payments.read.own'), async (req, res, next) => {
  try {
    const state = await readState();
    let ledger = state.ledger.filter(tx => tx.organizationId === req.user.organizationId);
    if (req.user.role === 'passenger') {
      const ownedTrips = new Set(state.bookings.filter(b => b.passengerUserId === req.user.id).map(b => b.id));
      ledger = ledger.filter(tx => ownedTrips.has(tx.trip));
    } else if (req.user.role === 'driver') {
      ledger = ledger.filter(tx => tx.driverId === req.user.driverId);
    }
    const refunds = (state.refunds || []).filter(r => r.organizationId === req.user.organizationId);
    const chargingExpenses = (state.chargingExpenses || []).filter(c => c.organizationId === req.user.organizationId);
    const staff = !['passenger', 'driver'].includes(req.user.role);
    res.json({ ledger: ledger.map(({ checkoutUrlEnc: _url, ...item }) => item),
      refunds: staff ? refunds : [], chargingExpenses: staff ? chargingExpenses : [] });
  } catch (err) {
    next(err);
  }
});

// Authorized Refund Workflow (Finance Officer only)
router.post('/:id/refund', requireAuth, requirePermission('payments.reconcile.own'), async (req, res, next) => {
  try {
    const prohibited = findProhibitedPaymentSecrets(req.body);
    if (prohibited) return res.status(400).json({ error: prohibited });
    const { amountPhp, reason } = req.body || {};
    const numAmount = Math.round(Number(amountPhp || 0));
    const safeReason = cleanText(reason, 180);
    if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 50000 || !safeReason) {
      return res.status(400).json({ error: 'Valid refund amount (₱1–₱50,000) and reason are required.' });
    }
    const result = await updateState(s => {
      const tx = s.ledger.find(item => item.id === req.params.id && item.organizationId === req.user.organizationId);
      if (!tx) return { status: 404, error: 'Payment entry not found.' };
      if (!transactionMatches(tx)) return { status: 409, error: 'Payment record requires review.' };
      if (tx.status !== 'reconciled') return { status: 409, error: 'Only settled transactions can be refunded.' };
      if (!s.refunds) s.refunds = [];
      const priorRefunded = s.refunds
        .filter(r => r.paymentId === tx.id)
        .reduce((sum, r) => sum + Number(r.amountPhp || 0), 0);
      const remaining = Math.max(0, Number(tx.amount || 0) - priorRefunded);
      if (numAmount > remaining) {
        return {
          status: 422,
          error: priorRefunded > 0
            ? `Cumulative refund exceeds payment. Remaining refundable balance on ${tx.id} is ₱${remaining}.`
            : `Refund cannot exceed settled payment amount (₱${tx.amount}).`,
        };
      }
      const id = `RFD-${String(s.refunds.length + 1).padStart(3, '0')}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      const refund = {
        id,
        organizationId: req.user.organizationId,
        paymentId: tx.id,
        tripId: tx.trip,
        driverName: tx.driver,
        amountPhp: numAmount,
        reason: safeReason,
        refundedBy: req.user.fullName,
        createdAt: new Date().toISOString(),
      };
      s.refunds.unshift(refund);
      pushAudit(s, req.user, 'payment.refund', 'payment', tx.id, { refundId: id, amountPhp: numAmount, reason: refund.reason });
      pushNotification(s, 'alert', `Refund ${id} (₱${numAmount}) authorized for ${tx.trip}: ${refund.reason}`, req.user.organizationId, 'cooperative_admin');
      return { refund };
    });
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// EV Charging Utility Expenses Log (Finance Officer only)
router.post('/charging-expenses', requireAuth, requirePermission('payments.reconcile.own'), async (req, res, next) => {
  try {
    const { vehicleId, stationName, energyKwh = 0, amountPhp, referenceNo = '', notes = '' } = req.body || {};
    const numAmount = Math.round(Number(amountPhp || 0));
    if (!vehicleId?.trim() || !stationName?.trim() || !Number.isFinite(numAmount) || numAmount < 0) {
      return res.status(400).json({ error: 'Vehicle ID, charging station name, and valid expense amount are required.' });
    }
    const result = await updateState(s => {
      if (!s.chargingExpenses) s.chargingExpenses = [];
      const id = `CHGEXP-${String(s.chargingExpenses.length + 1).padStart(2, '0')}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      const expense = {
        id,
        organizationId: req.user.organizationId,
        vehicleId: vehicleId.trim(),
        stationName: stationName.trim(),
        energyKwh: Number(energyKwh || 0),
        amountPhp: numAmount,
        referenceNo: referenceNo.trim(),
        notes: notes.trim(),
        recordedBy: req.user.fullName,
        createdAt: new Date().toISOString(),
      };
      s.chargingExpenses.unshift(expense);
      pushAudit(s, req.user, 'finance.charging_expense', 'payment', id, { vehicleId: expense.vehicleId, amountPhp: numAmount });
      return { expense };
    });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// Phase I: Finance verifies actual merchant receipt before marking digital/card payment reconciled
router.post('/:id/reconcile', requireAuth, requirePermission('payments.reconcile.own'), async (req, res, next) => {
  try {
    const prohibited = findProhibitedPaymentSecrets(req.body);
    if (prohibited) return res.status(400).json({ error: prohibited });
    const { receiptRef } = req.body || {};
    const safeRef = cleanText(receiptRef || '', 64);
    const result = await updateState(s => {
      const tx = s.ledger.find(item => item.id === req.params.id && item.organizationId === req.user.organizationId);
      if (!tx) return { status: 404, error: 'Payment entry not found.' };
      if (!transactionMatches(tx)) return { status: 409, error: 'Payment record requires review.' };
      if (tx.status === 'reconciled') {
        return { status: 409, error: `Transaction ${tx.id} is already verified and reconciled.` };
      }
      if (tx.paymentPhase === 'phase2_gateway') return { status: 409, error: 'Awaiting provider verification.' };
      if (tx.status !== 'pending-verify' || !/^[a-z0-9-]{4,64}$/i.test(tx.receiptRef || safeRef)
          || (safeRef && !/^[a-z0-9-]{4,64}$/i.test(safeRef))) {
        return { status: 409, error: 'Check the settlement status and merchant receipt reference.' };
      }
      if (tx.driverReceiptVerified !== true) return { status: 409, error: 'Missing receipt verification.' };
      tx.status = 'reconciled';
      tx.verifiedAt = new Date().toISOString();
      if (tx.method.includes('QR Ph')) tx.method = 'QR Ph (verified)';
      if (safeRef && !tx.receiptRef) tx.receiptRef = safeRef;
      tx.verifiedBy = req.user.fullName;
      tx.integritySig = signTransactionIntegrity(tx);
      pushAudit(s, req.user, 'payment.reconcile', 'payment', tx.id, { trip: tx.trip, amount: tx.amount, receiptRef: tx.receiptRef, verificationRef: safeRef || null });
      pushNotification(s, 'success', `Payment ${tx.id} (${tx.trip}) verified and reconciled by Finance.`, tx.organizationId, 'finance');
      return { payment: tx };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('payment.updated', { organizationId: req.user.organizationId });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/checkout', requireAuth, async (req, res) => {
  if (req.user.role !== 'passenger') return res.status(403).json({ error: 'Passenger account required.' });
  if (Object.keys(req.body || {}).length) return res.status(400).json({ error: 'Checkout uses the recorded fare only.' });
  const result = await updateState(async state => {
    const tx = state.ledger.find(t => t.id === req.params.id && t.organizationId === req.user.organizationId);
    const ride = tx && state.bookings.find(b => b.id === tx.trip && b.passengerUserId === req.user.id && b.organizationId === tx.organizationId);
    if (!ride) return { status: 404, error: 'Payment not found.' };
    if (!checkoutEnabled(state.governance)) return { status: 503, error: 'Online checkout is unavailable.' };
    if (!onlineMethods.includes(ride.payment) || tx.method !== ride.payment || !transactionMatches(tx)
        || ride.status !== 'completed' || tx.status !== 'pending-verify' || tx.amount !== ride.fare
        || !Number.isSafeInteger(tx.amount) || tx.amount < 1 || tx.paymentPhase !== 'phase2_gateway') {
      return { status: 409, error: 'This trip has no outstanding online fare.' };
    }
    try {
      return { checkoutUrl: await openCheckout(tx, ride) };
    } catch {
      return { status: 502, error: 'Could not open checkout. Refresh your payment status before retrying.' };
    }
  });
  return res.status(result.status || 200).json(result);
});

router.post('/webhooks/gateway', async (req, res) => {
  if (!env.paymongoWebhookSecret) return res.status(503).json({ error: 'Gateway unavailable.' });
  if (!validSignature(req.get('paymongo-signature'), req.rawBody)) return res.sendStatus(401);
  const result = await updateState(state => {
    if (!checkoutEnabled(state.governance)) return { status: 403, error: 'Checkout disabled.' };
    const settlement = verifySettlement(req.body, state);
    if (settlement.tx) {
      const { tx, booking } = settlement;
      pushAudit(state, { organizationId: tx.organizationId, fullName: 'PayMongo', role: 'system' },
        'payment.webhook_reconcile', 'payment', tx.id, { receipt: tx.receiptRef });
      pushNotification(state, 'success', 'Payment received for ' + tx.trip, tx.organizationId, 'passenger', booking.passengerUserId);
    }
    return settlement;
  });
  if (result.error) return res.status(result.status).json({ error: result.error });
  if (result.tx) broadcastEvent('payment.updated', { booking: result.booking });
  return res.json({ received: true, duplicate: Boolean(result.duplicate) });
});

export default router;
