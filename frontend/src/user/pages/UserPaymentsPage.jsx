import { useState } from 'react';
import { RefreshCw, Trash2, WalletCards } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { PaymentChoices, PaymentStatus } from '@/user/components/PaymentChoices.jsx';
import { peso, MAJOR_CARD_NETWORKS, DEBIT_CARD_NETWORKS, isCardPaymentMethod } from '@/lib/utils.js';

export default function UserPaymentsPage({ passengerPayments, preferredPayment, setPreferredPayment, onOpenQrModal, onUseForBooking }) {
  const { savedCards, saveCard, deleteSavedCard, refreshBootstrap, pushToast } = useApp();
  const query = new URLSearchParams(window.location.search);
  const returned = passengerPayments.find(item => item.id === query.get('payment') && item.paymentPhase === 'phase2_gateway');
  const [busy, setBusy] = useState(false);
  const [digits, setDigits] = useState('');
  const [network, setNetwork] = useState('Visa');
  const settled = passengerPayments.filter(tx => tx.status === 'reconciled').reduce((sum, tx) => sum + tx.amount, 0);
  const networks = preferredPayment === 'Debit Card' ? DEBIT_CARD_NETWORKS : MAJOR_CARD_NETWORKS;
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const card = await saveCard({ cardType: preferredPayment, cardBrand: preferredPayment === 'GCash' ? 'GCash' : network, cardLast4: digits, isDefault: false });
      if (card) setDigits('');
    } finally { setBusy(false); }
  }
  async function refresh() {
    setBusy(true);
    try { await refreshBootstrap(); }
    catch { pushToast('Payment status unavailable. Please retry.', 'error'); }
    finally { setBusy(false); }
  }
  return <section className="ev-wide">
    <div className="ev-title"><h1>Payments</h1><p>Choose how to pay and check your receipts.</p></div>
    {returned && <div className="ev-panel ev-stack mb-4" aria-live="polite">
      <div className="ev-row"><h2>Ride {returned.trip}</h2><strong>{peso(returned.amount)}</strong></div>
      {returned.status === 'pending-verify' && <p>{query.has('cancelled')
        ? 'Checkout closed. Refresh your payment status before trying again.'
        : 'Waiting for PayMongo to confirm your payment. If you already paid, check the status before trying again.'}</p>}
      <PaymentStatus transaction={returned}/>
      {returned.status === 'pending-verify' && <button type="button" className="ev-secondary" onClick={refresh} disabled={busy}>{busy ? 'Checking…' : 'Check status'}</button>}
    </div>}
    <div className="ev-grid">
      <div className="ev-panel ev-stack">
        <PaymentChoices value={preferredPayment} onChange={method => { setNetwork('Visa'); setDigits(''); setPreferredPayment(method); }} onGuide={onOpenQrModal}/>
        <button type="button" className="ev-primary" onClick={onUseForBooking}>Use {preferredPayment} for my next ride</button>
        {(isCardPaymentMethod(preferredPayment) || preferredPayment === 'GCash') && <details key={preferredPayment}>
          <summary className="font-semibold">Save a {preferredPayment === 'GCash' ? 'GCash' : 'card'} reminder</summary>
          <form className="ev-stack mt-3" onSubmit={save}>
            <p className="ev-hint">Save the last four digits to recognize this method. This won’t authorize payments.</p>
            {preferredPayment !== 'GCash' && <label className="ev-field">Card network<select value={network} onChange={e => setNetwork(e.target.value)}>{networks.map(n => <option key={n}>{n}</option>)}</select></label>}
            <label className="ev-field">Last four digits<input autoComplete="off" inputMode="numeric" maxLength={4} pattern="[0-9]{4}" required value={digits} onChange={e => setDigits(e.target.value.replace(/\D/g,''))}/></label>
            <button className="ev-secondary" disabled={busy || digits.length !== 4}>Save reminder</button>
          </form>
        </details>}
        {savedCards.length > 0 && <div><h2>Saved methods</h2>
          {savedCards.map(card => <div className="ev-item" key={card.id}>
            <WalletCards size={18}/><div><button type="button" className="ev-link" onClick={() => { setPreferredPayment(card.cardType); setNetwork(card.cardBrand); setDigits(''); }}>{card.cardType} · •••• {card.cardLast4}</button></div>
            <button type="button" className="ev-icon" aria-label={'Remove method ending in ' + card.cardLast4} onClick={() => window.confirm('Remove this saved method?') && deleteSavedCard(card.id)}><Trash2 size={17}/></button>
          </div>)}
        </div>}
      </div>
      <div className="ev-panel">
        <div className="ev-row"><h2>Transactions</h2><button type="button" className="ev-icon" aria-label="Refresh payment status" disabled={busy} onClick={refresh}><RefreshCw size={17}/></button></div>
        <p className="ev-hint">{peso(settled)} paid across completed rides</p>
        {!passengerPayments.length && <p className="my-6">Your first receipt will appear here.</p>}
        {passengerPayments.map(tx => <article key={tx.id} className="ev-item"><div>
          <div className="ev-row"><strong>{tx.method}</strong><strong>{peso(tx.amount)}</strong></div>
          <small>{tx.trip} · {tx.time}</small>
          <div className="mt-2 text-sm">{tx === returned && tx.status === 'pending-verify'
            ? 'Awaiting confirmation' : <PaymentStatus transaction={tx}/>}</div>
        </div></article>)}
      </div>
    </div>
  </section>;
}
