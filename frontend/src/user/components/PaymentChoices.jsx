import { useState } from 'react';
import { Banknote, CreditCard, Wallet, QrCode, Landmark } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { apiRequest } from '@/lib/api.js';
import { peso } from '@/lib/utils.js';

const choices = { Cash: Banknote, 'Debit Card': Landmark, 'Credit Card': CreditCard, GCash: Wallet, 'QR Ph': QrCode };
export function PaymentChoices({ value, onChange, onGuide }) {
  const { integrations } = useApp();
  const description = value === 'Cash' ? 'Pay your driver in cash after the ride.' : value === 'QR Ph' ? 'Scan the merchant QR inside the taxi and show your receipt.'
    : integrations.hostedCheckout ? 'Pay through PayMongo once the driver records your meter fare.'
      : 'In-cab payment only. Confirm availability with the driver before riding.';
  return <fieldset className="min-w-0"><legend className="font-semibold mb-2">Payment method</legend>
    <div className="ev-pay">{Object.entries(choices).map(([method, Icon]) =>
      <button type="button" key={method} aria-pressed={method === value} onClick={() => onChange(method)}><Icon/>{method}</button>)}</div>
    <p className="ev-hint mt-3">{description}</p>
    {value === 'QR Ph' && <button type="button" className="ev-link" onClick={onGuide}>How to pay by QR</button>}
  </fieldset>;
}

export function PaymentStatus({ transaction: tx }) {
  const { refreshBootstrap, pushToast } = useApp();
  const [busy, setBusy] = useState(false);
  if (!tx) return <p role="status">Waiting for a payment record.</p>;
  if (tx.status === 'reconciled') return <span className="font-semibold text-emerald-800">Paid · {tx.id}</span>;
  if (tx.status === 'disputed') return <span>Under review</span>;
  if (tx.paymentPhase !== 'phase2_gateway') return <span className="text-amber-800">Awaiting finance verification</span>;
  async function pay() {
    setBusy(true);
    try {
      const { checkoutUrl } = await apiRequest('/api/payments/' + encodeURIComponent(tx.id) + '/checkout', { method: 'POST' });
      if (new URL(checkoutUrl).origin !== 'https://checkout.paymongo.com') throw new Error('Invalid checkout address.');
      window.location.assign(checkoutUrl);
    } catch (err) {
      pushToast(err.message, 'error');
      await refreshBootstrap().catch(() => {});
      setBusy(false);
    }
  }
  return <button type="button" className="ev-primary" disabled={busy} onClick={pay}>{busy ? 'Opening checkout…' : 'Pay ' + peso(tx.amount) + ' with PayMongo'}</button>;
}
