import { broadcastEvent } from './wsHub.js';

/**
 * Notification Service (In-app + WebSocket push + optional FCM/SMS webhooks)
 */
export function dispatchNotification(state, {
  type = 'info',
  text,
  targetRole = 'all',
  targetUserId = null,
  organizationId = 'ORG-001',
}) {
  const entry = {
    id: `NTF-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    organizationId,
    type,
    text,
    targetRole,
    targetUserId,
    read: false,
    createdAt: new Date().toISOString(),
    time: 'Just now',
  };

  state.notifications.unshift(entry);
  if (state.notifications.length > 40) state.notifications.length = 40;

  broadcastEvent('notification.created', entry);

  // Optional external hooks (non-blocking if configured in .env)
  const smsWebhook = (process.env.SMS_WEBHOOK_URL || '').trim();
  if (smsWebhook) {
    fetch(smsWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    }).catch(() => {});
  }

  return entry;
}
