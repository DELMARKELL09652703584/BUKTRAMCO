import React from 'react';
import { QrCode, ShieldCheck } from 'lucide-react';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';

/**
 * Dialogs for Passenger QR Ph Payment Guide and Safety / SOS.
 */
export default function UserModals({
  qrModalOpen,
  setQrModalOpen,
  safetyModalOpen,
  setSafetyModalOpen,
  activeTrip,
}) {
  return (
    <>
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode size={18} className="text-[#087359]" />
              Pay by QR Ph
            </DialogTitle>
            <DialogDescription>
              Scan the cooperative’s QR code standee inside your EV taxi using GCash, Maya, or any PH banking app.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 rounded-2xl border border-[#dbe7e3] bg-[#f3f7f5] p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#087359] text-[11px] font-bold text-white">1</span>
              <p className="text-[#103e37]">Confirm the final authorized meter fare shown by your driver.</p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#087359] text-[11px] font-bold text-white">2</span>
              <p className="text-[#103e37]">Scan the BUKTRAMCO QR Ph standee inside the cab and complete the transfer.</p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#087359] text-[11px] font-bold text-white">3</span>
              <p className="text-[#103e37]">Show your confirmation receipt reference to the driver for verification.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={safetyModalOpen} onOpenChange={setSafetyModalOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck size={18} className="text-[#087359]" />
              Passenger Safety Center
            </DialogTitle>
            <DialogDescription>
              Direct emergency escalation to BUKTRAMCO Dispatch, Operations Manager, and Support.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-[#506c66]">
              Check the unit number and plate against your ride details. If you need assistance, send an SOS alert with your location directly to dispatch.
            </p>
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
