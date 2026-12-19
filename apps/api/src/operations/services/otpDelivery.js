import { env } from '../config/env.js';
import { isSupabaseConfigured } from '../config/supabase.js';

/**
 * Returns non-secret boolean readiness flags for external Phase I/II integrations.
 */
export function hasEmailOtpProvider() {
  return Boolean(env.resendApiKey);
}

export function hasSmsOtpProvider() {
  return Boolean(env.semaphoreApiKey);
}

export function hasOtpProvider() {
  return hasEmailOtpProvider() || hasSmsOtpProvider();
}

export function getIntegrationStatus() {
  return {
    supabaseConfigured: isSupabaseConfigured(),
    emailOtpConfigured: hasEmailOtpProvider(),
    smsOtpConfigured: hasSmsOtpProvider(),
    requireRegistrationOtp: env.requireRegistrationOtp && hasOtpProvider(),
    paymongoWebhookConfigured: Boolean(env.paymongoWebhookSecret),
    mayaWebhookConfigured: Boolean(env.mayaWebhookSecret),
    fcmConfigured: Boolean((process.env.FCM_SERVER_KEY || '').trim()),
    keepAlivePath: '/api/health',
  };
}

/**
 * Sends a 6-digit verification code via Semaphore SMS or Resend Email API
 * when configured in environment variables.
 */
export async function sendVerificationCode({
  email = '',
  phone = '',
  code,
  purpose = 'registration',
  fullName = '',
}) {
  const isReset = purpose === 'password_reset';
  const subject = isReset
    ? 'BUKTRAMCO Password Reset Code'
    : 'BUKTRAMCO Account Verification Code';
  const textBody = isReset
    ? `Hi ${fullName || 'User'}, your BUKTRAMCO password reset code is ${code}. Valid for 10 minutes.`
    : `Your BUKTRAMCO EV Taxi verification code is ${code}. Valid for 10 minutes.`;

  if (env.semaphoreApiKey && phone) {
    const resp = await fetch('https://api.semaphore.co/api/v4/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apikey: env.semaphoreApiKey,
        number: phone,
        message: textBody,
      }),
    });
    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      throw new Error(`Semaphore SMS delivery failed (${resp.status}): ${detail.slice(0, 120)}`);
    }
    return { delivered: true, channel: 'sms' };
  }

  if (env.resendApiKey && email) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.resendFromEmail,
        to: [email],
        subject,
        text: textBody,
      }),
    });
    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      throw new Error(`Resend email delivery failed (${resp.status}): ${detail.slice(0, 120)}`);
    }
    return { delivered: true, channel: 'email' };
  }

  return { delivered: false, channel: 'none' };
}
