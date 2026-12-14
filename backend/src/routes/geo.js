import { Router } from 'express';
import { BUKIDNON_LANDMARKS, computeRoutePreview } from '../services/geoService.js';
import { requireAuth } from '../middleware/auth.js';
import { readState, updateState } from '../services/store.js';

const router = Router();

router.get('/geo/landmarks', (_req, res) => {
  res.json({ landmarks: BUKIDNON_LANDMARKS });
});

router.get('/geo/route', requireAuth, async (req, res, next) => {
  try {
    const pickup = String(req.query.pickup || 'Valencia City Plaza');
    const dropoff = String(req.query.dropoff || 'Malaybalay Public Market');
    const route = await computeRoutePreview(pickup, dropoff);
    res.json({ route });
  } catch (err) {
    next(err);
  }
});

router.get('/notifications', requireAuth, async (req, res, next) => {
  try {
    const state = await readState();
    const { role, id: userId, organizationId } = req.user;
    const list = state.notifications.filter(n =>
      n.organizationId === organizationId
      && (n.targetRole === 'all' || n.targetRole === role || (n.targetUserId && n.targetUserId === userId)),
    );
    res.json({ notifications: list });
  } catch (err) {
    next(err);
  }
});

router.post('/notifications/:id/read', requireAuth, async (req, res, next) => {
  try {
    const result = await updateState(s => {
      const n = s.notifications.find(item => item.id === req.params.id);
      if (n) n.read = true;
      return { notification: n || null };
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/notifications/read-all', requireAuth, async (req, res, next) => {
  try {
    await updateState(s => {
      for (const n of s.notifications) {
        if (n.targetRole === 'all' || n.targetRole === req.user.role || n.targetUserId === req.user.id) {
          n.read = true;
        }
      }
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
