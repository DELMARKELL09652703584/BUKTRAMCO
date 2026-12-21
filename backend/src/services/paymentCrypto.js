import crypto from 'node:crypto';
import { env } from '../config/env.js';

export const SUPPORTED_PAYMENT_METHODS = Object.freeze([
  'Cash',
  'QR Ph',
  'Debit Card',
  'Credit Card',
  'GCash',
]);

export const SUPPORTED_CARD_BRANDS = Object.freeze([
  'Visa',
  'Mastercard',
  'JCB',
  'American Express',
  'UnionPay',
  'Discover',
  'BancNet',
]);

const FORBIDDEN_RAW_FIELDS = new Set([
  'cardnumber',
  'card_number',
  'pan',
  'fullpan',
  'cvv',
  'cvc',
  'cid',
  'securitycode',
  'security_code',
  'pin',
  'mpin',
  'cvv2',
  'cvc2',
  'cardpin',
  'gcashpin',
  'gcashmpin',
  'cardsecuritycode',
]);

function deriveKey(purpose) {
  const material = env.paymentEncryptionKey || `${env.jwtSecret}:buktramco:${purpose}`;
  return crypto
    .createHmac('sha256', material)
    .update(`buktramco-v1-${purpose}`)
    .digest();
}

/**
 * Authenticated AES-256-GCM encryption for stored payment metadata
 * (cardholder names, masked wallet numbers, card expiration).
 */
export function encryptSensitiveValue(plaintext) {
  const text = String(plaintext || '').trim();
  if (!text) return null;

  const key = deriveKey('aes256gcm-at-rest');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts AES-256-GCM protected values; passes plain legacy strings through safely.
 */
export function decryptSensitiveValue(ciphertext) {
  if (!ciphertext) return null;
  const raw = String(ciphertext);
  if (!raw.startsWith('enc:v1:')) return raw;

  const parts = raw.split(':');
  if (parts.length !== 5) return null;
  const [, , ivHex, tagHex, dataHex] = parts;
  try {
    const key = deriveKey('aes256gcm-at-rest');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Generates an HMAC-SHA256 tamper-evidence signature for completed ledger entries.
 */
export function signTransactionIntegrity({ id, trip, driverId, amount, method, receiptRef }) {
  const key = deriveKey('ledger-hmac');
  const canonical = `${id || ''}|${trip || ''}|${driverId || ''}|${Number(amount || 0)}|${method || ''}|${receiptRef || ''}`;
  return crypto.createHmac('sha256', key).update(canonical).digest('hex').slice(0, 32);
}

export function transactionMatches(tx) {
  // Older manual receipts may predate signatures. A hosted fare always has one.
  if (tx.integritySig == null) return tx.paymentPhase !== 'phase2_gateway';
  if (!/^[a-f0-9]{32}$/.test(tx.integritySig)) return false;
  return crypto.timingSafeEqual(Buffer.from(signTransactionIntegrity(tx), 'hex'), Buffer.from(tx.integritySig, 'hex'));
}

/**
 * Strips control characters and caps length to protect against injection & log spoofing.
 */
export function cleanText(value, maxLen = 100) {
  return [...String(value || '')]
    .map(ch => {
      const code = ch.charCodeAt(0);
      return (code < 32 || code === 127 || ch === '<' || ch === '>') ? ' ' : ch;
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * PCI-DSS & e-Wallet Safeguard:
 * Blocks requests carrying raw 13-19 digit PANs, CVV/CVC, or MPIN fields
 * so unencrypted full card numbers and security codes never reach BUKTRAMCO storage.
 */
export function findProhibitedPaymentSecrets(body) {
  if (!body || typeof body !== 'object') return null;

  for (const [k, v] of Object.entries(body)) {
    const normKey = k.toLowerCase().replace(/[-_\s]/g, '');
    if (v && typeof v === 'object') {
      const nested = findProhibitedPaymentSecrets(v);
      if (nested) return nested;
    }
    if (FORBIDDEN_RAW_FIELDS.has(normKey) && String(v || '').trim().length > 0) {
      return `Field '${k}' is prohibited: full card numbers, CVV/CVC, or MPINs must never be sent to or stored by the server.`;
    }
    if ((typeof v === 'string' || typeof v === 'number') && !['clientsyncid', 'syncid'].includes(normKey)) {
      const compactDigits = String(v).replace(/[\s-]/g, '');
      if (/\d{13,19}/.test(compactDigits)) {
        return `Prohibited full card sequence detected in '${k}'. Transmit masked last-4 digits only.`;
      }
    }
  }
  return null;
}

export function isCardMethod(method) {
  return method === 'Debit Card' || method === 'Credit Card';
}

export function maskMobileNumber(raw = '') {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('63') && digits.length >= 12 ? `0${digits.slice(2)}` : digits;
  if (normalized.length < 7) return `•••• ${normalized.slice(-4)}`;
  return `${normalized.slice(0, 4)} ••• ${normalized.slice(-4)}`;
}

/**
 * Validates and normalizes payment metadata for Cash, Debit Card, Credit Card, GCash & QR Ph.
 * Rejects malformed expiries, expired cards, invalid card brands, or invalid PH mobile numbers.
 */
export function validateAndNormalizePayment({
  payment = 'Cash',
  cardBrand = null,
  cardLast4 = null,
  cardholderName = null,
  cardExpiry = null,
  gcashNumber = null,
  gcashAccountName = null,
  requireStrictDetails = false,
} = {}) {
  if (!SUPPORTED_PAYMENT_METHODS.includes(payment)) {
    return { error: 'Payment method must be Cash, Debit Card, Credit Card, GCash, or QR Ph.' };
  }

  if (payment === 'Cash' || payment === 'QR Ph' || (!requireStrictDetails && !gcashNumber && !cardBrand && !cardLast4 && !cardholderName && !cardExpiry)) {
    return {
      payment,
      cardBrand: null,
      cardLast4: null,
      cardholderName: null,
      cardExpiry: null,
      gcashPhoneMasked: null,
    };
  }

  if (payment === 'GCash') {
    const rawStr = String(gcashNumber || '').trim();
    const digits = rawStr.replace(/\D/g, '');
    const normalizedDigits = digits.startsWith('63') && digits.length >= 12 ? `0${digits.slice(2)}` : digits;
    const isAlreadyMasked = rawStr.includes('•') && normalizedDigits.length >= 4;

    if (requireStrictDetails && !isAlreadyMasked && !/^09\d{9}$/.test(normalizedDigits)) {
      return { error: 'GCash payment requires a valid 11-digit PH mobile number (09XXXXXXXXX).' };
    }
    if (rawStr && !isAlreadyMasked && normalizedDigits.length > 0 && !/^09\d{9}$/.test(normalizedDigits)) {
      return { error: 'Invalid GCash mobile number format. Use 09XX XXX XXXX.' };
    }

    const last4 = normalizedDigits.length >= 4
      ? normalizedDigits.slice(-4)
      : String(cardLast4 || '').replace(/\D/g, '').slice(-4);
    if (requireStrictDetails && last4.length !== 4) {
      return { error: 'GCash payment requires a valid registered mobile number.' };
    }

    const acct = cleanText(gcashAccountName || cardholderName || '', 80) || null;
    if (requireStrictDetails && (!acct || acct.length < 2)) {
      return { error: 'GCash payment requires the registered account name.' };
    }

    const masked = isAlreadyMasked ? rawStr : (normalizedDigits.length >= 10 ? maskMobileNumber(normalizedDigits) : (last4 ? `•••• ${last4}` : null));

    return {
      payment,
      cardBrand: 'GCash',
      cardLast4: last4.length === 4 ? last4 : null,
      cardholderName: acct,
      cardExpiry: null,
      gcashPhoneMasked: masked,
    };
  }

  // Debit Card / Credit Card
  const rawBrand = cleanText(cardBrand || 'Visa', 32);
  const matchedBrand = SUPPORTED_CARD_BRANDS.find(b => b.toLowerCase() === rawBrand.toLowerCase());
  if (cardBrand && !matchedBrand) {
    return { error: `Unsupported card network '${rawBrand}'. Supported: ${SUPPORTED_CARD_BRANDS.join(', ')}.` };
  }
  const brand = matchedBrand || 'Visa';

  const digits = String(cardLast4 || '').replace(/\D/g, '');
  if (digits.length > 4) {
    return { error: 'Only the masked last 4 digits of a card may be transmitted.' };
  }
  if (requireStrictDetails && digits.length !== 4) {
    return { error: `${payment} requires valid masked last 4 card digits.` };
  }

  const holder = cleanText(cardholderName || '', 80) || null;
  if (requireStrictDetails && (!holder || holder.length < 2)) {
    return { error: `${payment} requires the cardholder name.` };
  }

  const exp = cleanText(cardExpiry || '', 7) || null;
  if (exp) {
    const m = exp.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!m) {
      return { error: 'Card expiration date must use MM/YY format.' };
    }
    const expYear = 2000 + Number(m[2]);
    const expMonth = Number(m[1]);
    const now = new Date();
    if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < (now.getMonth() + 1))) {
      return { error: 'Selected card has expired. Use a valid future expiration date.' };
    }
  } else if (requireStrictDetails) {
    return { error: `${payment} requires a valid expiration date (MM/YY).` };
  }

  return {
    payment,
    cardBrand: brand,
    cardLast4: digits.length === 4 ? digits : null,
    cardholderName: holder,
    cardExpiry: exp,
    gcashPhoneMasked: null,
  };
}

export function presentSavedCard(card) {
  if (!card) return card;
  const { id, userId, cardType, cardBrand, cardLast4, isDefault } = card;
  const masked = '•••• ' + cardLast4;
  // Old generated labels could contain a name or expiration date.
  const generated = /••••|\b\d{2}\/\d{2}\b/.test(card.label || '');
  const label = !generated && card.label ? card.label : cardBrand + ' ' + masked;
  return { id, userId, cardType, cardBrand, cardLast4, isDefault: Boolean(isDefault), label,
    gcashPhoneMasked: cardType === 'GCash' ? masked : null };
}
