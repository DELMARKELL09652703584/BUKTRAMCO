import crypto from 'node:crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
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
    res.json({ ledger });
  } catch (err) {
    next(err);
  }
});

// Phase I: Finance verifies actual merchant receipt before marking QR Ph reconciled
router.post('/:id/reconcile', requireAuth, requirePermission('payments.reconcile.own'), async (req, res, next) => {
  try {
    const { receiptRef } = req.body || {};
    const result = await updateState(s => {
      const tx = s.ledger.find(item => item.id === req.params.id && item.organizationId === req.user.organizationId);
      if (!tx) return { status: 404, error: 'Payment entry not found.' };
      tx.status = 'reconciled';
      if (tx.method.includes('QR Ph')) tx.method = 'QR Ph (verified)';
      if (receiptRef?.trim()) tx.receiptRef = receiptRef.trim();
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

// Phase II Optional Expansion (Slide 8): PayMongo / Maya Checkout signed webhook endpoint
router.post('/webhooks/gateway', async (req, res, next) => {
  try {
    const provider = String(req.headers['x-gateway-provider'] || req.body?.provider || 'paymongo').toLowerCase();
    const signature = String(req.headers['x-webhook-signature'] || '');
    const secret = provider === 'maya' ? env.mayaWebhookSecret : env.paymongoWebhookSecret;

    if (!secret) {
      return res.status(503).json({
        error: `Phase II ${provider} gateway is not enabled. Configure ${provider.toUpperCase()}_WEBHOOK_SECRET after cooperative approval.`,
      });
    }

    const expected = crypto.createHmac('sha256', secret).update(JSON.stringify(req.body || {})).digest('hex');
    if (!signature || signature !== expected) {
      return res.status(401).json({ error: 'Invalid signed webhook signature.' });
    }

    const { paymentId, eventId } = req.body || {};
    const result = await updateState(s => {
      if (!s.governance.phase2Approved) {
        return { status: 403, error: 'Phase II gateway settlement is pending cooperative board approval.' };
      }
      const tx = s.ledger.find(item => item.id === paymentId);
      if (!tx) return { status: 404, error: 'Payment transaction not found.' };
      tx.status = 'reconciled';
      tx.paymentPhase = 'phase2_gateway';
      tx.gatewayProvider = provider;
      tx.gatewayEventId = eventId || `EVT-${Date.now()}`;
      tx.verifiedBy = `${provider} webhook`;
      pushAudit(s, { id: 'WEBHOOK', fullName: `${provider} Webhook`, role: 'system', organizationId: tx.organizationId }, 'payment.webhook_reconcile', 'payment', tx.id, { provider, eventId: tx.gatewayEventId });
      return { payment: tx };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json({ received: true, ...result });
  } catch (err) {
    next(err);
  }
});

export default router;
