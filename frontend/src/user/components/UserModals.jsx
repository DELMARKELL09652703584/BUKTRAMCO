import React from 'react';
import { PhoneCall, QrCode, ShieldCheck } from 'lucide-react';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';

/**
 * Dialogs for Passenger QR Ph Payment Guide, Ride Notifications, and Safety / SOS.
 */
export default function UserModals({
  qrModalOpen,
  setQrModalOpen,
  notifOpen,
  setNotifOpen,
  safetyModalOpen,
  setSafetyModalOpen,
  activeTrip,
  notifications,
}) {
  return (
    <>
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Cash, Card, GCash &amp; QR Ph Guide</DialogTitle>
            <DialogDescription>
              Pay with Cash, any major Debit or Credit Card (Visa, Mastercard, JCB, American Express, UnionPay, Discover, BancNet), GCash wallet, or scan the BUKTRAMCO QR Ph standee inside the cab.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
            <div className="flex h-32 w-32 items-center justify-center rounded-2xl border-2 border-dashed border-[#2563eb] bg-white text-[#2563eb] shadow-xs">
              <QrCode size={76} />
            </div>
            <div className="mt-3 text-sm font-bold text-[#0b1f3a]">BUKTRAMCO COOPERATIVE · PAYMENTS</div>
            <div className="mt-2 flex flex-wrap justify-center gap-1">
              {['Cash', 'Visa', 'Mastercard', 'JCB', 'Amex', 'UnionPay', 'BancNet', 'GCash'].map(tag => (
                <span key={tag} className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  {tag}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">Final fare always follows the authorized meter.</p>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Ride &amp; System Notifications</DialogTitle>
            <DialogDescription>Real-time driver acceptance, arrival, and payment alerts</DialogDescription>
          </DialogHeader>
          <div className="mobile-scroll max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {notifications.length ? notifications.map(n => (
              <div key={n.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <div className="font-semibold text-[#0b1f3a]">{n.text}</div>
                <div className="mt-1 text-[10.5px] text-slate-500">{n.time || 'Recent'}</div>
              </div>
            )) : <p className="text-xs text-slate-500">No notifications yet.</p>}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={safetyModalOpen} onOpenChange={setSafetyModalOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck size={18} className="text-[#2563eb]" />
              Passenger Safety Center
            </DialogTitle>
            <DialogDescription>
              Direct emergency escalation to BUKTRAMCO Dispatch, Operations Manager, and Support.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <div className="font-semibold text-[#0b1f3a]">Verified Cooperative Fleet</div>
              <p className="mt-1 leading-relaxed">
                All BUKTRAMCO EV taxis display verified unit numbers, registered plates, and GPS tracking under RA 10173 privacy safeguards.
              </p>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-[#eff6ff] p-3 text-xs text-[#0b1f3a]">
              <PhoneCall size={15} className="shrink-0 text-[#2563eb]" />
              <div>
                <div className="font-semibold">24/7 Dispatch Desk &amp; Roadside Help</div>
                <div className="text-[11px] text-slate-600">Send an instant SOS ping with your GPS location below.</div>
              </div>
            </div>
            <SosEmergencyButton
              bookingId={activeTrip?.id || null}
              locationLabel={activeTrip ? `${activeTrip.pickup} → ${activeTrip.dropoff}` : 'Valencia – Malaybalay Corridor'}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
