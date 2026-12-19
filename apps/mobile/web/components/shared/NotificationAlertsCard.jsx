import React, { useState } from 'react';
import { Bell, BellRing, Volume2 } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import {
  getNotificationPermission,
  isBrowserNotificationSupported,
  playNotificationChime,
  requestBrowserNotifications,
} from '@/lib/alerts.js';
import { Button } from '@/components/ui/button.jsx';
import { Switch } from '@/components/ui/switch.jsx';

/**
 * Shared sound chime & browser push notification card for Passenger Account
 * and Driver Profile tabs.
 */
export default function NotificationAlertsCard() {
  const { soundAlertsEnabled, toggleSoundAlerts, pushToast } = useApp();
  const [perm, setPerm] = useState(() => getNotificationPermission());
  const pushSupported = isBrowserNotificationSupported();

  async function handleEnablePush() {
    const next = await requestBrowserNotifications();
    setPerm(next);
    if (next === 'granted') {
      playNotificationChime('booking');
      pushToast('Browser ride notifications enabled!');
    } else if (next === 'denied') {
      pushToast('Notifications blocked in browser settings.', 'error');
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ebf6f1] text-[#184a3a]">
            <Volume2 size={15} />
          </div>
          <div>
            <div className="font-extrabold text-[#12332c]">Booking Sound Chime Alerts</div>
            <div className="text-[10.5px] text-[#6d8c83]">Play ringtone when new rides or updates arrive</div>
          </div>
        </div>
        <Switch checked={soundAlertsEnabled} onCheckedChange={toggleSoundAlerts} aria-label="Toggle booking sound alerts" />
      </div>

      {pushSupported && (
        <div className="flex items-center justify-between gap-2 border-t border-emerald-950/[0.06] pt-2.5">
          <div className="flex items-center gap-2 text-[11px] text-[#4e6e65]">
            <BellRing size={13} className={perm === 'granted' ? 'text-emerald-600' : 'text-amber-600'} />
            <span>
              Phone Pop-up Alerts:{' '}
              <strong className="text-[#12332c]">
                {perm === 'granted' ? 'Active' : perm === 'denied' ? 'Blocked in browser' : 'Not enabled'}
              </strong>
            </span>
          </div>
          {perm !== 'granted' && (
            <Button type="button" size="sm" variant="outline" onClick={handleEnablePush} className="h-7 rounded-lg px-2.5 text-[10.5px] font-bold">
              <Bell size={11} className="mr-1" /> Enable
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
