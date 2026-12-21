import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { decryptSensitiveValue, encryptSensitiveValue, signTransactionIntegrity, transactionMatches } from './paymentCrypto.js';

export const onlineMethods = ['Debit Card', 'Credit Card', 'GCash'];

function origin() {
  try {
    const url = new URL(env.mobileOrigin);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.origin;
  } catch { /* Missing return URL disables checkout. */ }
  return null;
}

export function checkoutEnabled(governance) {
  return Boolean(governance?.phase2Approved && governance.phase2Provider === 'paymongo'
    && /^sk_(test|live)_/.test(env.paymongoSecretKey) && env.paymongoWebhookSecret && origin());
}

function trustedCheckout(value) {
  try {
    const url = new URL(value);
    if (url.origin === 'https://checkout.paymongo.com' && !url.username && !url.password) return url.href;
  } catch { /* Reject missing or malformed links. */ }
  throw new Error('Invalid provider checkout URL');
}

export async function openCheckout(tx, booking) {
  if (tx.checkoutId) return trustedCheckout(decryptSensitiveValue(tx.checkoutUrlEnc));
  const method = booking.payment === 'GCash' ? 'gcash' : 'card';
  const back = origin() + '/passenger?payment=' + encodeURIComponent(tx.id);
  const response = await fetch('https://api.paymongo.com/v2/checkout_sessions', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(env.paymongoSecretKey + ':').toString('base64'),
      'Idempotency-Key': 'buktramco-' + tx.id,
    },
    body: JSON.stringify({ data: { attributes: {
      line_items: [{ name: 'BUKTRAMCO ride ' + booking.id, amount: tx.amount * 100, currency: 'PHP', quantity: 1 }],
      payment_method_types: [method], reference_number: tx.id,
      success_url: back, cancel_url: back + '&cancelled=1',
    } } }),
  });
  if (!response.ok) throw new Error('Checkout unavailable');
  const { data } = await response.json();
  const url = trustedCheckout(data?.attributes?.checkout_url);
  if (!/^cs_[A-Za-z0-9_-]+$/.test(data?.id || '')) throw new Error('Invalid provider checkout ID');
  const encrypted = encryptSensitiveValue(url);
  // Only the winner of the database claim may return a redirect to the passenger.
  const db = getSupabaseAdmin();
  if (db) {
    const claim = await db.from('payments').update({ checkout_id: data.id, checkout_url_enc: encrypted })
      .eq('id', tx.id).eq('status', 'pending-verify').is('checkout_id', null).select('id').single();
    if (claim.error || !claim.data) throw new Error('Could not reserve checkout');
  }
  tx.checkoutId = data.id;
  tx.checkoutUrlEnc = encrypted;
  return url;
}

export function validSignature(header, raw) {
  if (!header || !raw || !env.paymongoWebhookSecret) return false;
  const fields = Object.fromEntries(header.split(',').map(s => s.trim().split('=')));
  const signature = env.paymongoSecretKey.startsWith('sk_live_') ? fields.li : fields.te;
  if (!/^\d+$/.test(fields.t) || Math.abs(Date.now() / 1000 - Number(fields.t)) > 300
      || !/^[a-f0-9]{64}$/i.test(signature || '')) return false;
  const expected = crypto.createHmac('sha256', env.paymongoWebhookSecret)
    .update(fields.t + '.').update(raw).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

export function verifySettlement(body, state) {
  const event = body?.data?.attributes || body?.data;
  if (event?.type !== 'checkout_session.payment.paid') return { ignored: true };
  const session = event.data;
  const details = session?.attributes;
  const tx = state.ledger.find(item => item.checkoutId && item.checkoutId === session?.id);
  const booking = tx && state.bookings.find(b => b.id === tx.trip && b.organizationId === tx.organizationId);
  const paid = Array.isArray(details?.payments) && details.payments.find(p => p?.attributes?.status === 'paid');
  const attrs = paid?.attributes;
  const live = env.paymongoSecretKey.startsWith('sk_live_');
  const expectedMethod = booking?.payment === 'GCash' ? 'gcash' : 'card';
  if (!tx || !booking || booking.status !== 'completed' || tx.paymentPhase !== 'phase2_gateway'
      || !transactionMatches(tx) || tx.method !== booking.payment || details?.reference_number !== tx.id || !/^pay_[\w-]+$/.test(paid?.id || '')
      || attrs.amount !== tx.amount * 100 || attrs.currency !== 'PHP' || attrs.source?.type !== expectedMethod
      || (event.livemode ?? attrs.livemode) !== live || (attrs.livemode != null && attrs.livemode !== live)
      || tx.amount !== booking.fare || !onlineMethods.includes(booking.payment)) {
    return { status: 422, error: 'Payment does not match a completed ride.' };
  }
  if (tx.status === 'reconciled' && tx.receiptRef === paid.id) return { duplicate: true, deduplicated: true };
  if (tx.status !== 'pending-verify' || state.ledger.some(item => item.receiptRef === paid.id)) {
    return { status: 409, error: 'Payment already recorded or under review.' };
  }
  tx.receiptRef = paid.id;
  tx.status = 'reconciled';
  tx.verifiedBy = 'PayMongo';
  tx.verifiedAt = new Date().toISOString();
  tx.checkoutUrlEnc = null;
  tx.integritySig = signTransactionIntegrity(tx);
  return { tx, booking };
}
