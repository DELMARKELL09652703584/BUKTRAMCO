import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { cleanText, findProhibitedPaymentSecrets } from '../services/paymentCrypto.js';
import { pushAudit, pushNotification, readState, updateState } from '../services/store.js';

const router = Router();

router.get('/', requireAuth, requirePermission('remittances.read.own'), async (req, res, next) => {
  try {
    const state = await readState();
    let items = state.remittances.filter(r => r.organizationId === req.user.organizationId);
    if (req.user.role === 'driver') {
      items = items.filter(r => r.driverId === req.user.driverId);
    }
    res.json({ remittances: items });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requirePermission('remittances.create.own'), async (req, res, next) => {
  try {
    const prohibited = findProhibitedPaymentSecrets(req.body);
    if (prohibited) return res.status(400).json({ error: prohibited });
    const { cashCollectedPhp, qrCollectedPhp = 0, remittedAmountPhp, referenceNo, notes = '' } = req.body || {};
    const remitted = Math.round(Number(remittedAmountPhp));
    const cash = Math.round(Number(cashCollectedPhp || 0));
    const qr = Math.round(Number(qrCollectedPhp || 0));
    if (!cleanText(referenceNo, 64) || !Number.isFinite(cash) || !Number.isFinite(qr) || !Number.isFinite(remitted) || remitted <= 0 || remitted > 500000 || cash < 0 || qr < 0) {
      return res.status(400).json({ error: 'Remitted amount must be between ₱1 and ₱500,000.' });
    }
    const result = await updateState(s => {
      const driver = s.drivers.find(d => d.id === req.user.driverId);
      if (!driver) return { status: 404, error: 'Driver profile not found.' };
      if (s.remittances.some(r => r.organizationId === req.user.organizationId && r.referenceNo?.toLowerCase() === cleanText(referenceNo, 64).toLowerCase())) {
        return { status: 409, error: 'This remittance reference is already recorded.' };
      }
      const id = `REM-${101 + s.remittances.length}`;
      const record = {
        id,
        organizationId: req.user.organizationId,
        driverId: driver.id,
        driverName: driver.name,
        shiftDate: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }),
        cashCollectedPhp: cash,
        qrCollectedPhp: qr,
        remittedAmountPhp: remitted,
        referenceNo: cleanText(referenceNo || `COOP-${id}`, 64) || `COOP-${id}`,
        notes: cleanText(notes, 200),
        status: 'submitted',
        verifiedBy: null,
        createdAt: new Date().toISOString(),
      };
      s.remittances.unshift(record);
      pushAudit(s, req.user, 'remittance.submit', 'remittance', id, { remittedAmountPhp: remitted, referenceNo: record.referenceNo });
      pushNotification(s, 'info', `${driver.name} submitted shift remittance ${id} (₱${remitted}).`, req.user.organizationId, 'finance');
      return { remittance: record };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/verify', requireAuth, requirePermission('remittances.verify.own'), async (req, res, next) => {
  try {
    const { status = 'verified' } = req.body || {};
    if (!['verified', 'flagged'].includes(status)) {
      return res.status(400).json({ error: 'Status must be verified or flagged.' });
    }
    const result = await updateState(s => {
      const rec = s.remittances.find(r => r.id === req.params.id && r.organizationId === req.user.organizationId);
      if (!rec) return { status: 404, error: 'Remittance record not found.' };
      if (rec.status !== 'submitted') {
        return { status: 409, error: `Remittance ${rec.id} has already been reviewed (${rec.status}).` };
      }
      rec.status = status;
      rec.verifiedBy = req.user.fullName;
      pushAudit(s, req.user, `remittance.${status}`, 'remittance', rec.id, { driverName: rec.driverName, amount: rec.remittedAmountPhp });
      return { remittance: rec };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
