import { useEffect, useState } from 'react';
import { Bell, CarFront, UserRound, Zap } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import UpdateAppCard from './UpdateAppCard.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog.jsx';
import './mobility.css';

function Brand() {
  return <div className="ev-brand"><span><Zap fill="currentColor" size={23} /></span>BUKTRAMCO</div>;
}

export default function MobileShell({ brandSubtitle, headerRight, showHeader = true, tabs = [], activeTab, onTabChange, children }) {
  const { workspace, setWorkspace, notifications, markAllNotificationsRead, isOffline, offlineQueue, syncOfflineQueue, apiConnected, refreshBootstrap, pushToast } = useApp();
  const driver = workspace === 'driver';
  const [open, setOpen] = useState(false);
  const unread = notifications.filter(n => !n.read).length;
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [activeTab, showHeader, workspace]);
  if (!showHeader) return (
    <div className="ev ev-auth">
      <div className="ev-scene">
        <Brand />
        <div className="ev-intro">
          <span className="ev-eyebrow">{driver ? 'Driver portal' : 'Bukidnon • EV Taxi'}</span>
          <h2>{driver ? <>Your shift,<br/>in one place.</> : <>Your ride across<br/>Bukidnon.</>}</h2>
          <p>{driver ? 'Manage trips, check your range and track earnings.' : 'Book an electric taxi from Valencia to Malaybalay.'}</p>
        </div>
        <img width="800" height="540" src="/bukidnon.svg" alt="" />
      </div>
      <div className="ev-signin">
        <div className="ev-switch" role="group" aria-label="Choose your app">
          <button type="button" aria-pressed={!driver} onClick={() => setWorkspace('user')}><UserRound/>Passenger</button>
          <button type="button" aria-pressed={driver} onClick={() => setWorkspace('driver')}><CarFront/>Driver</button>
        </div>
        <UpdateAppCard variant="banner" />
        {children}
      </div>
    </div>
  );
  return <div className="ev ev-app">
    <header className="ev-bar"><div className="ev-wrap">
      <div><Brand/><div className="ev-subtitle">{brandSubtitle}</div></div>
      <nav aria-label={driver ? 'Driver navigation' : 'Passenger navigation'}>
        {tabs.map(({ id, label, icon: Icon, badge }) =>
          <button type="button" key={id} aria-current={id === activeTab ? 'page' : undefined} onClick={() => onTabChange(id)}>
            <Icon/>{label}{badge > 0 && <small>{badge}</small>}
          </button>)}
      </nav>
      <div className="ev-actions">
        <button type="button" className="ev-icon" aria-label={'Notifications, ' + unread + ' unread'} onClick={() => setOpen(true)}>
          <Bell size={19}/>{unread > 0 && <small>{unread}</small>}
        </button>
        {headerRight}
      </div>
    </div></header>
    <div className="ev-wrap ev-content">
      <UpdateAppCard variant="banner"/>
      {(isOffline || offlineQueue.length > 0 || !apiConnected) && <div className="ev-warning" role="status">
        {isOffline ? 'Offline. Live updates are paused.' : !apiConnected ? 'Connection interrupted.' : 'Waiting to sync.'} {offlineQueue.length > 0 && offlineQueue.length + ' pending changes.'}
        {!isOffline && <button className="ev-link" onClick={() => (offlineQueue.length ? syncOfflineQueue() : refreshBootstrap()).catch(err => pushToast(err.message, 'error'))}>Retry</button>}
      </div>}
      {children}
    </div>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent><DialogHeader><DialogTitle>Notifications</DialogTitle>
        <DialogDescription>{unread ? unread + ' unread updates' : 'You’re all caught up.'}</DialogDescription></DialogHeader>
        {unread > 0 && <button className="ev-link" onClick={() => markAllNotificationsRead()}>Mark all as read</button>}
        {notifications.map(n => <div key={n.id} className="ev-item"><Bell size={17}/><div><p className={n.read ? '' : 'font-semibold'}>{n.text}</p><small>{n.createdAt ? new Date(n.createdAt).toLocaleString('en-PH') : n.time}</small></div></div>)}
      </DialogContent>
    </Dialog>
  </div>;
}
