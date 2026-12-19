import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { webhookRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { pushAudit, pushNotification, readState, updateState } from '../services/store.js';

const router = Router();

const refundSchema = z.object({
  amountPhp: z.coerce.number().finite().positive('Valid refund amount (> 0) and reason are required.'),
  reason: z.string().trim().min(1, 'Valid refund amount (> 0) and reason are required.').max(500),
});

const chargingExpenseSchema = z.object({
  vehicleId: z.string().trim().min(1, 'Vehicle ID, charging station name, and valid expense amount are required.'),
  stationName: z.string().trim().min(1, 'Vehicle ID, charging station name, and valid expense amount are required.'),
  energyKwh: z.coerce.number().finite().min(0).default(0),
  amountPhp: z.coerce.number().finite().min(0, 'Vehicle ID, charging station name, and valid expense amount are required.'),
  referenceNo: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

const reconcileSchema = z.object({
  receiptRef: z.string().trim().max(120).optional(),
});

router.get('/', requireAuth, requirePermission('payments.read.own'), async (req, res, next) => {
  try {
    const state = await readState();
    let ledger = state.ledger.filter(tx => tx.organizationId === req.user.organizationId);
    if (req.user.role === 'passenger') {
      const ownedTrips = new Set(state.bookings.filter(b => b.passengerUserId === req.user.id || b.passenger === req.user.fullName).map(b => b.id));
      ledger = ledger.filter(tx => ownedTrips.has(tx.trip));
    } else if (req.user.role === 'driver') {
      ledger = ledger.filter(tx => tx.driverId === req.user.driverId);
    }
    const refunds = (state.refunds || []).filter(r => r.organizationId === req.user.organizationId);
    const chargingExpenses = (state.chargingExpenses || []).filter(c => c.organizationId === req.user.organizationId);
    res.json({ ledger, refunds, chargingExpenses });
  } catch (err) {
    next(err);
  }
});

// Authorized Refund Workflow (Finance Officer only)
router.post('/:id/refund', requireAuth, requirePermission('payments.reconcile.own'), validateBody(refundSchema), async (req, res, next) => {
  try {
    const { amountPhp, reason } = req.body;
    const numAmount = Math.round(amountPhp);
    const result = await updateState(s => {
      const tx = s.ledger.find(item => item.id === req.params.id && item.organizationId === req.user.organizationId);
      if (!tx) return { status: 404, error: 'Payment entry not found.' };
      if (numAmount > Number(tx.amount || 0)) {
        return { status: 422, error: `Refund cannot exceed settled payment amount (₱${tx.amount}).` };
      }
      if (!s.refunds) s.refunds = [];
      const id = `RFD-${String(s.refunds.length + 1).padStart(3, '0')}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      const refund = {
        id,
        organizationId: req.user.organizationId,
        paymentId: tx.id,
        tripId: tx.trip,
        driverName: tx.driver,
        amountPhp: numAmount,
        reason,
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
router.post('/charging-expenses', requireAuth, requirePermission('payments.reconcile.own'), validateBody(chargingExpenseSchema), async (req, res, next) => {
  try {
    const { vehicleId, stationName, energyKwh, amountPhp, referenceNo, notes } = req.body;
    const numAmount = Math.round(amountPhp);
    const result = await updateState(s => {
      if (!s.chargingExpenses) s.chargingExpenses = [];
      const id = `CHGEXP-${String(s.chargingExpenses.length + 1).padStart(2, '0')}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      const expense = {
        id,
        organizationId: req.user.organizationId,
        vehicleId,
        stationName,
        energyKwh,
        amountPhp: numAmount,
        referenceNo,
        notes,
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

// Phase I: Finance verifies actual merchant receipt before marking QR Ph reconciled
router.post('/:id/reconcile', requireAuth, requirePermission('payments.reconcile.own'), validateBody(reconcileSchema), async (req, res, next) => {
  try {
    const { receiptRef } = req.body;
    const result = await updateState(s => {
      const tx = s.ledger.find(item => item.id === req.params.id && item.organizationId === req.user.organizationId);
      if (!tx) return { status: 404, error: 'Payment entry not found.' };
      tx.status = 'reconciled';
      if (tx.method.includes('QR Ph')) tx.method = 'QR Ph (verified)';
      if (receiptRef) tx.receiptRef = receiptRef;
      tx.verifiedBy = req.user.fullName;
      pushAudit(s, req.user, 'payment.reconcile', 'payment', tx.id, { trip: tx.trip, amount: tx.amount, receiptRef: tx.receiptRef });
      pushNotification(s, 'success', `Payment ${tx.id} (${tx.trip}) verified and reconciled by Finance.`);
      return { payment: tx };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

function timingSafeEqualHex(aHex, bHex) {
  const a = Buffer.from(String(aHex || '').trim(), 'utf8');
  const b = Buffer.from(String(bHex || '').trim(), 'utf8');
  return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Verifies signed webhook payloads against the exact raw HTTP body bytes
 * and enforces a replay-protection timestamp window on PayMongo signatures.
 */
function verifyGatewaySignature(headers, rawBody, parsedBody, secret) {
  const rawPayload = Buffer.isBuffer(rawBody)
    ? rawBody.toString('utf8')
    : JSON.stringify(parsedBody || {});

  const directSig = String(headers['x-webhook-signature'] || '').trim();
  if (directSig) {
    const expected = crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');
    return { valid: timingSafeEqualHex(directSig, expected), reason: 'invalid_signature' };
  }

  const paymongoSig = String(headers['paymongo-signature'] || '').trim();
  if (paymongoSig) {
    const parts = Object.fromEntries(paymongoSig.split(',').map(kv => kv.trim().split('=')));
    const ts = Number(parts.t);
    if (!Number.isFinite(ts) || (!parts.li && !parts.te)) {
      return { valid: false, reason: 'malformed_paymongo_signature' };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSec - ts) > env.webhookReplayWindowSec) {
      return { valid: false, reason: 'timestamp_expired' };
    }
    const signed = crypto.createHmac('sha256', secret).update(`${parts.t}.${rawPayload}`).digest('hex');
    const valid = timingSafeEqualHex(parts.li || parts.te, signed);
    return { valid, reason: valid ? 'ok' : 'invalid_signature' };
  }

  return { valid: false, reason: 'missing_signature' };
}

// Phase II Optional Expansion (Slide 8): PayMongo / Maya Checkout signed webhook endpoint
router.post('/webhooks/gateway', webhookRateLimiter, async (req, res, next) => {
  try {
    const provider = String(req.headers['x-gateway-provider'] || req.body?.provider || 'paymongo').toLowerCase();
    const secret = provider === 'maya' ? env.mayaWebhookSecret : env.paymongoWebhookSecret;

    if (!secret) {
      return res.status(503).json({
        error: `Phase II ${provider} gateway is not enabled. Configure ${provider.toUpperCase()}_WEBHOOK_SECRET after cooperative approval.`,
      });
    }

    const verification = verifyGatewaySignature(req.headers, req.rawBody, req.body, secret);
    if (!verification.valid) {
      return res.status(401).json({
        error: verification.reason === 'timestamp_expired'
          ? 'Webhook signature timestamp outside allowed replay window.'
          : 'Invalid signed webhook signature.',
      });
    }

    const { paymentId, tripId, eventId } = req.body || {};
    const result = await updateState(s => {
      if (!s.governance.phase2Approved) {
        return { status: 403, error: 'Phase II gateway settlement is pending cooperative board approval.' };
      }
      const tx = s.ledger.find(item => item.id === paymentId || (tripId && item.trip === tripId));
      if (!tx) return { status: 404, error: 'Payment transaction not found.' };
      if (tx.gatewayEventId && eventId && tx.gatewayEventId === eventId) {
        return { payment: tx, duplicate: true };
      }
      tx.status = 'reconciled';
      tx.paymentPhase = 'phase2_gateway';
      tx.gatewayProvider = provider;
      tx.gatewayEventId = eventId || `EVT-${Date.now()}`;
      tx.verifiedBy = `${provider} webhook`;
      pushAudit(s, { id: 'WEBHOOK', fullName: `${provider} Webhook`, role: 'system', organizationId: tx.organizationId }, 'payment.webhook_reconcile', 'payment', tx.id, { provider, eventId: tx.gatewayEventId });
      pushNotification(s, 'success', `Phase II ${provider.toUpperCase()} webhook reconciled ${tx.id} (${tx.trip}).`, tx.organizationId, 'finance');
      return { payment: tx };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json({ received: true, ...result });
  } catch (err) {
    next(err);
  }
});

export default router;
