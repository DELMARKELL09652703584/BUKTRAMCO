import { PaymentStatus } from './PaymentChoices.jsx';
import React from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Textarea } from '@/components/ui/input.jsx';
import { formatPaymentDisplay, peso } from '@/lib/utils.js';

const RATING_LABELS = {
  1: 'Needs improvement',
  2: 'Fair',
  3: 'Good ride',
  4: 'Great service',
  5: 'Excellent EV ride!',
};

function ReceiptRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-[#64748b]">{label}</span>
      <span className="text-right font-semibold text-[#0b1f3a]">{value}</span>
    </div>
  );
}

/**
 * Completed ride digital receipt card with fare summary, authorized discount breakdown,
 * and interactive 5-star feedback form.
 */
export default function TripReceiptCard({
  trip,
  transaction,
  rating,
  setRating,
  comment,
  setComment,
  onSubmitRating,
  onBookAnother,
}) {
  return (
    <div className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_16px_-4px_rgba(11,31,58,0.06)]">
      <div className="flex flex-col items-center rounded-xl bg-gradient-to-b from-[#eff6ff] to-white py-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm shadow-emerald-900/15">
          <CheckCircle2 size={24} />
        </div>
        <h3 className="mt-2.5 text-lg font-bold text-[#0b1f3a]">Trip Completed</h3>
        <p className="text-[11.5px] text-slate-500">Thank you for riding zero-emission with BUKTRAMCO.</p>
        <div className="mt-2 text-2xl font-extrabold text-[#2563eb] tabular-nums">
          {peso(trip.fare)}
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5 text-xs">
        <ReceiptRow label="Trip ID" value={trip.id} />
        <ReceiptRow label="Route" value={`${trip.pickup} → ${trip.dropoff}`} />
        <ReceiptRow label="Driver / EV" value={`${trip.driver || '-'} · ${trip.unit || '-'}`} />
        <PaymentStatus transaction={transaction}/>
        <ReceiptRow label="Payment" value={formatPaymentDisplay(trip.payment, trip.cardBrand, trip.cardLast4, trip.gcashPhoneMasked)} />
        {trip.discount > 0 && (
          <>
            <ReceiptRow label="Meter fare" value={peso(trip.meterFare)} />
            <ReceiptRow label={`Discount (${trip.discountReason || 'Authorized'})`} value={`−${peso(trip.discount)}`} />
          </>
        )}
        <div className="user-receipt-divider flex justify-between pt-2 text-sm font-extrabold text-[#0b1f3a]">
          <span>Final fare</span>
          <span className="tabular-nums">{peso(trip.fare)}</span>
        </div>
        <p className="border-t border-slate-200/80 pt-2 text-[11px] leading-snug text-slate-500">
          Digital trip summary only — does not replace any legally required official invoice or receipt.
        </p>
      </div>

      <div className="rounded-xl border border-[#e2e8f0] p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#0b1f3a]">Rate Your Ride</span>
          <span className="text-[10.5px] font-semibold text-amber-700">
            {RATING_LABELS[trip.feedback?.rating ?? rating] || 'Tap stars to rate'}
          </span>
        </div>
        <div role="radiogroup" aria-label="Rate your ride" className="mt-2 flex gap-1.5 text-amber-400">
          {[1, 2, 3, 4, 5].map(i => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-label={`${i} star${i === 1 ? '' : 's'}`}
              disabled={Boolean(trip.feedback)}
              aria-checked={(trip.feedback?.rating ?? rating) === i}
              onClick={() => setRating(i)}
              className="rounded-lg p-1 transition hover:scale-110 hover:bg-amber-50 cursor-pointer"
            >
              <Star
                size={22}
                fill={(trip.feedback?.rating ?? rating) >= i ? 'currentColor' : 'none'}
                className={(trip.feedback?.rating ?? rating) >= i ? '' : 'text-[#e2e8f0]'}
              />
            </button>
          ))}
        </div>
        {!trip.feedback ? (
          <div className="mt-2.5 space-y-2">
            <Textarea aria-label="Ride feedback" maxLength={500}
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Share feedback on comfort, cleanliness, or driver courtesy..."
              className="min-h-[56px] rounded-xl text-xs"
            />
            <Button type="button" size="sm" variant="secondary" disabled={!rating} onClick={onSubmitRating} className="w-full rounded-xl text-xs font-bold">
              Submit Rating & Feedback
            </Button>
          </div>
        ) : (
          <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800">
            Saved {trip.feedback.rating}/5 {trip.feedback.comment ? `— “${trip.feedback.comment}”` : ''}
          </p>
        )}
      </div>

      <Button
        variant="outline"
        onClick={onBookAnother}
        className="h-10 w-full rounded-xl text-xs font-bold"
      >
        Book Another EV Ride
      </Button>
    </div>
  );
}
