import React from 'react';
import { QrCode } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';

/**
 * Dialogs for Passenger QR Ph Payment Guide and real-time ride notifications.
 */
export default function UserModals({
  qrModalOpen,
  setQrModalOpen,
  notifOpen,
  setNotifOpen,
  notifications,
}) {
  return (
    <>
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">In-Cab QR Ph Payment Guide</DialogTitle>
            <DialogDescription>
              Scan the authorized BUKTRAMCO cooperative QR Ph standee inside the EV taxi and show the merchant receipt to the driver.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center rounded-2xl border border-[#dfeae5] bg-[#f7fbf9] p-6 text-center">
            <div className="flex h-36 w-36 items-center justify-center rounded-2xl border-2 border-dashed border-[#184a3a] bg-white text-[#184a3a] shadow-xs">
              <QrCode size={84} />
            </div>
            <div className="mt-3 text-sm font-extrabold text-[#12332c]">BUKTRAMCO COOPERATIVE · QR PH</div>
            <p className="mt-1 text-xs text-[#608077]">Final fare follows the authorized meter.</p>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Ride & System Notifications</DialogTitle>
            <DialogDescription>Real-time driver acceptance, decline, arrival, and payment alerts</DialogDescription>
          </DialogHeader>
          <div className="mobile-scroll max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {notifications.length ? notifications.map(n => (
              <div key={n.id} className="rounded-xl border border-[#dfeae5] bg-[#f7fbf9] p-3 text-xs">
                <div className="font-semibold text-[#12332c]">{n.text}</div>
                <div className="mt-1 text-[10px] text-[#6d8c83]">{n.time || 'Recent'}</div>
              </div>
            )) : <p className="text-xs text-muted-foreground">No notifications yet.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
