import crypto from 'node:crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { cleanText, findProhibitedPaymentSecrets, signTransactionIntegrity } from '../services/paymentCrypto.js';
import { pushAudit, pushNotification, readState, updateState } from '../services/store.js';

const router = Router();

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
      if (tx.status === 'reconciled') {
        return { status: 409, error: `Transaction ${tx.id} is already verified and reconciled.` };
      }
      tx.status = 'reconciled';
      if (tx.method.includes('QR Ph')) tx.method = 'QR Ph (verified)';
      if (safeRef) tx.receiptRef = safeRef;
      tx.verifiedBy = req.user.fullName;
      tx.integritySig = signTransactionIntegrity(tx);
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

function verifyGatewaySignature(headers, body, secret) {
  const payload = JSON.stringify(body || {});
  const directSig = String(headers['x-webhook-signature'] || '');
  if (directSig) {
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    return timingSafeEqualHex(directSig, expected);
  }
  const paymongoSig = String(headers['paymongo-signature'] || '');
  if (paymongoSig) {
    const parts = Object.fromEntries(paymongoSig.split(',').map(kv => kv.trim().split('=')));
    if (parts.t && (parts.li || parts.te)) {
      const signed = crypto.createHmac('sha256', secret).update(`${parts.t}.${payload}`).digest('hex');
      return timingSafeEqualHex(parts.li || parts.te, signed);
    }
  }
  return false;
}

// Phase II Optional Expansion (Slide 8): PayMongo / Maya Checkout signed webhook endpoint
router.post('/webhooks/gateway', async (req, res, next) => {
  try {
    const provider = String(req.headers['x-gateway-provider'] || req.body?.provider || 'paymongo').toLowerCase();
    const secret = provider === 'maya' ? env.mayaWebhookSecret : env.paymongoWebhookSecret;

    if (!secret) {
      return res.status(503).json({
        error: `Phase II ${provider} gateway is not enabled. Configure ${provider.toUpperCase()}_WEBHOOK_SECRET after cooperative approval.`,
      });
    }

    if (!verifyGatewaySignature(req.headers, req.body, secret)) {
      return res.status(401).json({ error: 'Invalid signed webhook signature.' });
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
