import React, { useState } from 'react';
import { AlertOctagon, ShieldAlert } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Textarea } from '@/components/ui/input.jsx';

/**
 * Shared one-tap Emergency SOS Assistance button & confirmation dialog
 * used across Passenger and Driver active trip cards and support panels.
 */
export default function SosEmergencyButton({
  bookingId = null,
  locationLabel = 'Valencia – Malaybalay Corridor',
  compact = false,
}) {
  const { triggerSosAlert } = useApp();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleConfirmSos(e) {
    e.preventDefault();
    setBusy(true);
    let coordsText = 'GPS unavailable. Route or service area: ' + locationLabel;
    if (typeof navigator !== 'undefined' && navigator.geolocation?.getCurrentPosition) {
      await new Promise(resolve => {
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            coordsText = `${locationLabel} (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`;
            resolve();
          },
          resolve,
          { timeout: 2500 },
        );
      });
    }
    try {
      const ticket = await triggerSosAlert({ bookingId, locationLabel: coordsText, details });
      if (ticket) {
        setDetails('');
        setOpen(false);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className={
          compact
            ? 'h-8.5 gap-1 rounded-xl border-rose-300 bg-rose-50 px-2.5 text-[11px] font-extrabold text-rose-700 hover:bg-rose-100 hover:text-rose-800'
            : 'h-9.5 w-full gap-1.5 rounded-xl border-rose-300 bg-rose-50 text-xs font-extrabold text-rose-700 hover:bg-rose-100 hover:text-rose-800'
        }
      >
        <AlertOctagon size={14} />
        <span>SOS Emergency</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700">
              <ShieldAlert size={18} />
              Emergency Assistance Alert
            </DialogTitle>
            <DialogDescription>
              Send an urgent request to BUKTRAMCO dispatch and support{bookingId ? ' for ' + bookingId : ''}. The request includes GPS if available. It requires an internet connection and does not call emergency services.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmSos} className="space-y-3">
            <Textarea
              aria-label="Emergency details" maxLength={1000}
              rows={3}
              value={details}
              onChange={e => setDetails(e.target.value)}
              placeholder="Optional: describe the emergency (e.g. flat tire, medical help, roadside issue)..."
              className="text-xs focus-visible:border-rose-400 focus-visible:ring-rose-500/20"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy} className="bg-rose-600 text-white hover:bg-rose-700">
                {busy ? 'Sending SOS Alert...' : 'Send SOS Now'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
