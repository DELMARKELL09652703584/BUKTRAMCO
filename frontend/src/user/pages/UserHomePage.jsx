import { ShieldCheck, ArrowUpRight, ReceiptText, WalletCards } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ActiveRideTracker from '@/user/components/ActiveRideTracker.jsx';
import BookingForm from '@/user/components/BookingForm.jsx';
import TripReceiptCard from '@/user/components/TripReceiptCard.jsx';

export default function UserHomePage({ firstName, showTracking, showReceipt, canCreateRide, activePassengerTrip: trip,
  onOpenSafety, onNavigateTab, bookingProps, trackingProps, receiptProps }) {
  const { ledger, bookings } = useApp();
  const due = ledger.filter(t => t.status === 'pending-verify' && t.paymentPhase === 'phase2_gateway');
  return <section className="ev-wide">
    <div className="ev-row ev-title ev-ride-title">
      <div><h1>{trip ? showReceipt ? 'Trip summary' : 'Your ride' : 'Hi, ' + firstName}</h1>
        <p>{trip ? trip.pickup + ' → ' + trip.dropoff : 'Where are you headed?'}</p></div>
      <button type="button" className="ev-secondary text-rose-800" onClick={onOpenSafety}><ShieldCheck size={18}/>Safety</button>
    </div>
    {due.length > 0 && !showReceipt && <button type="button" className="ev-warning ev-row w-full mb-4" onClick={() => onNavigateTab('payments')}>{due.length} ride payment{due.length > 1 ? 's' : ''} due · View payments <ArrowUpRight size={18}/></button>}
    {!trip && canCreateRide && <BookingForm {...bookingProps}/>}
    {trip && <div className="ev-grid">
      {showTracking && <ActiveRideTracker key={trip.id} trip={trip} {...trackingProps}/>}
      {showReceipt && <TripReceiptCard key={trip.id} trip={trip} {...receiptProps}/>}
      <aside className="ev-panel">
        <h2>Ride details</h2>
        <button className="ev-item" onClick={() => onNavigateTab('trips')}><span className="ev-badge"><ReceiptText/></span><div>My trips<small>{bookings.length} rides and requests</small></div><ArrowUpRight size={17}/></button>
        <button className="ev-item" onClick={() => onNavigateTab('payments')}><span className="ev-badge"><WalletCards/></span><div>Payments<small>{due.length ? 'Payment due' : 'Methods and transaction history'}</small></div><ArrowUpRight size={17}/></button>
      </aside>
    </div>}
  </section>;
}
