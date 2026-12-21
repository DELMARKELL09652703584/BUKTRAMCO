import React from 'react';
import SupportTicketsPage from '@/admin/pages/SupportTicketsPage.jsx';
import { useApp } from '@/app/context.jsx';
import { TabsContent } from '@/components/ui/tabs.jsx';
import DispatchModals from '@/dispatcher/components/DispatchModals.jsx';
import DispatcherLayout from '@/dispatcher/layouts/DispatcherLayout.jsx';
import DispatchQueuePage from '@/dispatcher/pages/DispatchQueuePage.jsx';
import DispatchReportsPage from '@/dispatcher/pages/DispatchReportsPage.jsx';
import DriverMonitoringPage from '@/dispatcher/pages/DriverMonitoringPage.jsx';
import VehicleMonitoringPage from '@/dispatcher/pages/VehicleMonitoringPage.jsx';
import { downloadCsv } from '@/lib/utils.js';
import './styles/dispatcher.css';

/**
 * Dispatcher Web System portal managing the live corridor booking queue,
 * EV Range Guard evaluations, driver/vehicle telemetry, assisted entries, and CSV exports.
 */
export default function DispatcherApp() {
  const {
    fleet, drivers, bookings, supportTickets, chargingStations, rangePolicy, governance, pilotMetrics,
    assignBooking, autoMatchBooking, cancelBooking, expireBookingOffer, createBooking, setRangePolicy, updateGovernance, pushToast,
  } = useApp();

  const queue = bookings.filter(b => ['pending', 'accepted', 'declined', 'timed_out', 'confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status));
  const [queueFilter, setQueueFilter] = React.useState('all');
  const visibleQueue = queue.filter(b => {
    if (queueFilter === 'pending') return ['pending', 'timed_out'].includes(b.status);
    if (queueFilter === 'active') return ['confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status);
    return true;
  });

  const [selectedId, setSelectedId] = React.useState(null);
  const selectedBooking = visibleQueue.find(b => b.id === selectedId)
    || queue.find(b => b.id === selectedId)
    || bookings.find(b => b.id === selectedId)
    || visibleQueue[0]
    || queue[0]
    || bookings[0];

  const [hotlineOpen, setHotlineOpen] = React.useState(false);
  const [hotlinePassenger, setHotlinePassenger] = React.useState('Walk-in passenger');
  const [hotlinePickup, setHotlinePickup] = React.useState('Valencia City Plaza');
  const [hotlineDropoff, setHotlineDropoff] = React.useState('Malaybalay Public Market');
  const [hotlinePayment, setHotlinePayment] = React.useState('Cash');
  const [bookingChannel, setBookingChannel] = React.useState('hotline');

  const [overrideConfirmUnit, setOverrideConfirmUnit] = React.useState(null);
  const [policyOverride, setPolicyOverride] = React.useState(null);
  const policyDraft = policyOverride || rangePolicy;

  const requiredRangeKm = selectedBooking
    ? Math.round(
      Number(selectedBooking.distanceKm || 5)
      + Number(policyDraft.pickupEstimateKm || 0)
      + Number(policyDraft.chargingAccessKm || 0)
      + Number(policyDraft.reserveKm || 0),
    )
    : 0;

  const units = fleet.map(v => {
    const isAvail = v.status === 'available';
    const hasRange = v.rangeKm >= requiredRangeKm;
    const eligible = isAvail && hasRange;
    const reason = !isAvail
      ? `Unavailable (${v.status})`
      : !hasRange
        ? `Range ${v.rangeKm} km < ${requiredRangeKm} km required`
        : `Eligible (+${v.rangeKm - requiredRangeKm} km margin)`;
    return { ...v, required: requiredRangeKm, eligible, reason };
  });

  async function handleRangePolicyUpdate(field, rawValue) {
    const val = Math.max(0, Math.min(100, Math.round(Number(rawValue) || 0)));
    const next = { ...policyDraft, [field]: val };
    setPolicyOverride(next);
    await setRangePolicy({ [field]: val });
    setPolicyOverride(null);
  }

  async function submitHotlineBooking(e) {
    e.preventDefault();
    if (!hotlinePassenger.trim() || !hotlinePickup.trim() || !hotlineDropoff.trim()) return;
    if (hotlinePickup.trim().toLowerCase() === hotlineDropoff.trim().toLowerCase()) {
      pushToast('Pickup and drop-off must be different locations.', 'error');
      return;
    }
    const created = await createBooking({
      passenger: hotlinePassenger.trim(),
      pickup: hotlinePickup.trim(),
      dropoff: hotlineDropoff.trim(),
      payment: hotlinePayment,
      channel: bookingChannel,
    });
    if (created) {
      setSelectedId(created.id);
      setHotlineOpen(false);
    }
  }

  async function handleAssign(unitId, allowFallback = false) {
    if (!selectedBooking) return;
    await assignBooking(selectedBooking.id, unitId, {
      manualFallbackOverride: allowFallback,
      overrideNote: allowFallback ? 'Manual dispatch fallback override authorized' : '',
    });
    setOverrideConfirmUnit(null);
  }

  function exportOperationalReport() {
    const columns = ['booking_id', 'channel', 'status', 'passenger', 'pickup', 'dropoff', 'distance_km', 'range_required_km', 'unit', 'driver', 'fare_php', 'payment'];
    downloadCsv('buktramco-dispatch-report', [
      columns,
      ...bookings.map(b => [b.id, b.channel, b.status, b.passenger, b.pickup, b.dropoff, b.distanceKm, b.rangeRequired || '', b.unit || '', b.driver || '', b.fare, b.payment]),
    ]);
    pushToast('Dispatch operational report exported as CSV.');
  }

  const pendingCount = queue.filter(b => b.status === 'pending').length;
  const activeTripCount = queue.filter(b => ['confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status)).length;
  const availableUnitsCount = fleet.filter(v => v.status === 'available').length;
  const attentionUnitsCount = fleet.filter(v => ['charging', 'low-battery', 'maintenance'].includes(v.status)).length;
  const appCount = bookings.filter(b => b.channel === 'app').length;
  const hotlineCount = bookings.filter(b => b.channel === 'hotline').length;
  const hailCount = bookings.filter(b => b.channel === 'street-hail').length;
  const openSupportCount = (supportTickets || []).filter(t => ['open', 'in-review', 'escalated'].includes(t.status)).length;

  return (
    <>
      <DispatcherLayout
        manualDispatchFallback={governance.manualDispatchFallback}
        onToggleManualFallback={checked => updateGovernance({ manualDispatchFallback: checked })}
        onOpenStreetHail={() => { setBookingChannel('street-hail'); setHotlineOpen(true); }}
        onOpenHotline={() => { setBookingChannel('hotline'); setHotlineOpen(true); }}
        pendingCount={pendingCount}
        activeTripCount={activeTripCount}
        availableUnitsCount={availableUnitsCount}
        fleetCount={fleet.length}
        attentionUnitsCount={attentionUnitsCount}
        driversCount={drivers.length}
        openSupportCount={openSupportCount}
      >
        <TabsContent value="console">
          <DispatchQueuePage
            queueCount={queue.length}
            pendingCount={pendingCount}
            activeTripCount={activeTripCount}
            visibleQueue={visibleQueue}
            queueFilter={queueFilter}
            setQueueFilter={setQueueFilter}
            selectedBooking={selectedBooking}
            onSelectBooking={setSelectedId}
            onAutoMatch={autoMatchBooking}
            onExpireOffer={expireBookingOffer}
            onCancelBooking={id => cancelBooking(id, 'Cancelled by dispatcher')}
            policyDraft={policyDraft}
            requiredRangeKm={requiredRangeKm}
            units={units}
            manualDispatchFallback={governance.manualDispatchFallback}
            fleet={fleet}
            chargingStations={chargingStations}
            bookings={bookings}
            onPolicyUpdate={handleRangePolicyUpdate}
            onAssignUnit={unitId => handleAssign(unitId)}
            onRequestOverride={setOverrideConfirmUnit}
          />
        </TabsContent>

        <TabsContent value="drivers">
          <DriverMonitoringPage drivers={drivers} />
        </TabsContent>

        <TabsContent value="vehicles">
          <VehicleMonitoringPage fleet={fleet} />
        </TabsContent>

        <TabsContent value="support">
          <SupportTicketsPage embedded />
        </TabsContent>

        <TabsContent value="reports">
          <DispatchReportsPage
            bookings={bookings}
            appCount={appCount}
            hotlineCount={hotlineCount}
            hailCount={hailCount}
            pilotMetrics={pilotMetrics}
            onExportCsv={exportOperationalReport}
          />
        </TabsContent>
      </DispatcherLayout>

      <DispatchModals
        hotlineOpen={hotlineOpen}
        setHotlineOpen={setHotlineOpen}
        bookingChannel={bookingChannel}
        setBookingChannel={setBookingChannel}
        hotlinePassenger={hotlinePassenger}
        setHotlinePassenger={setHotlinePassenger}
        hotlinePickup={hotlinePickup}
        setHotlinePickup={setHotlinePickup}
        hotlineDropoff={hotlineDropoff}
        setHotlineDropoff={setHotlineDropoff}
        hotlinePayment={hotlinePayment}
        setHotlinePayment={setHotlinePayment}
        onSubmitHotlineBooking={submitHotlineBooking}
        overrideConfirmUnit={overrideConfirmUnit}
        setOverrideConfirmUnit={setOverrideConfirmUnit}
        onConfirmOverride={unitId => handleAssign(unitId, true)}
      />
    </>
  );
}
