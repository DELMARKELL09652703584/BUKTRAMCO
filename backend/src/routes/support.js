import { Router } from 'express';
import { roleHasPermission } from '../config/permissions.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { pushAudit, pushNotification, readState, updateState } from '../services/store.js';
import { broadcastEvent } from '../services/wsHub.js';

const router = Router();
const VALID_STATUSES = ['open', 'in-review', 'escalated', 'resolved', 'closed'];
const VALID_PRIORITIES = ['low', 'normal', 'high', 'urgent'];

function isStaffSupportReader(role) {
  return ['cooperative_admin', 'operations_manager', 'management', 'dispatch', 'customer_support'].includes(role);
}

router.get('/', requireAuth, requirePermission('support.read.own'), async (req, res, next) => {
  try {
    const state = await readState();
    const { role, id: userId, organizationId } = req.user;
    const orgTickets = (state.supportTickets || []).filter(t => t.organizationId === organizationId);
    const tickets = isStaffSupportReader(role)
      ? orgTickets
      : orgTickets.filter(t => t.requesterUserId === userId);
    res.json({ tickets });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const canCreate = roleHasPermission(req.user.role, 'support.create.own')
      || roleHasPermission(req.user.role, 'support.manage.own');
    if (!canCreate) {
      return res.status(403).json({ error: `Role '${req.user.role}' cannot submit support tickets.` });
    }
    const {
      subject,
      description,
      category = 'General',
      priority = 'normal',
      bookingId = null,
    } = req.body || {};
    if (!subject?.trim() || !description?.trim()) {
      return res.status(400).json({ error: 'Subject and description are required.' });
    }

    const safePriority = VALID_PRIORITIES.includes(priority) ? priority : 'normal';
    const result = await updateState(s => {
      if (!s.supportTickets) s.supportTickets = [];
      const id = `SUP-${String(s.supportTickets.length + 1).padStart(3, '0')}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      const nowIso = new Date().toISOString();
      const ticket = {
        id,
        organizationId: req.user.organizationId,
        requesterUserId: req.user.id,
        requesterName: req.user.fullName,
        requesterRole: req.user.role,
        bookingId: bookingId?.trim() || null,
        category: String(category).trim() || 'General',
        priority: safePriority,
        subject: subject.trim(),
        description: description.trim(),
        status: 'open',
        assignedToRole: safePriority === 'urgent' ? 'operations_manager' : 'customer_support',
        resolutionNote: null,
        resolvedBy: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      s.supportTickets.unshift(ticket);
      pushAudit(s, req.user, 'support.create', 'support_ticket', id, { category: ticket.category, priority: safePriority, bookingId: ticket.bookingId });
      pushNotification(s, safePriority === 'urgent' ? 'alert' : 'info', `Support ${id}: ${ticket.subject}`, req.user.organizationId, 'customer_support');
      return { ticket };
    });

    broadcastEvent('support.created', {
      id: result.ticket.id,
      subject: result.ticket.subject,
      priority: result.ticket.priority,
      requesterRole: result.ticket.requesterRole,
    });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requirePermission('support.manage.own'), async (req, res, next) => {
  try {
    const { status, resolutionNote, assignedToRole, priority } = req.body || {};
    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid support ticket status.' });
    }
    if (priority && !VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'Invalid support ticket priority.' });
    }
    const result = await updateState(s => {
      const ticket = (s.supportTickets || []).find(t => t.id === req.params.id && t.organizationId === req.user.organizationId);
      if (!ticket) return { status: 404, error: 'Support ticket not found.' };
      if (status) ticket.status = status;
      if (resolutionNote !== undefined) ticket.resolutionNote = String(resolutionNote).trim() || null;
      if (assignedToRole && ['customer_support', 'operations_manager', 'dispatch'].includes(assignedToRole)) {
        ticket.assignedToRole = assignedToRole;
      }
      if (priority) ticket.priority = priority;
      if (ticket.status === 'resolved' || ticket.status === 'closed') {
        ticket.resolvedBy = req.user.fullName;
      }
      ticket.updatedAt = new Date().toISOString();
      pushAudit(s, req.user, 'support.update', 'support_ticket', ticket.id, { status: ticket.status, assignedToRole: ticket.assignedToRole });
      if (ticket.requesterUserId) {
        pushNotification(s, 'info', `Support ${ticket.id} updated: ${ticket.status}`, req.user.organizationId, ticket.requesterRole, ticket.requesterUserId);
      }
      return { ticket };
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    broadcastEvent('support.updated', { id: result.ticket.id, status: result.ticket.status });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
