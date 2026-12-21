import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, LocateFixed, MapPin, Maximize2, Minimize2, X } from 'lucide-react';
import { createCorridorLeafletMap, escapeHtml } from '@/lib/leafletMap.js';
import { cn, CORRIDOR_CENTER, findNearestLandmark, PILOT_LANDMARKS, toCorridorLatLng } from '@/lib/utils.js';

/**
 * Shared Leaflet instance + marker layer hook used by both the inline card map
 * and the full-screen interactive modal map without duplicating map setup.
 */
function useCorridorMapInstance(mapElRef, {
  pickupName,
  dropoffName,
  pickupPin,
  dropoffPin,
  interactive,
  landmarks,
  nearbyUnits,
  assignedUnit,
  showRoute,
  fullScreen,
  onLandmarkClick,
}) {
  const instanceRef = useRef(null);
  const fitKeyRef = useRef('');
  const onLandmarkClickRef = useRef(onLandmarkClick);

  useEffect(() => {
    onLandmarkClickRef.current = onLandmarkClick;
  }, [onLandmarkClick]);

  useEffect(() => {
    if (!mapElRef.current) return undefined;
    const ctrl = createCorridorLeafletMap(mapElRef.current, {
      center: CORRIDOR_CENTER,
      zoom: fullScreen ? 12 : 11,
      zoomControl: Boolean(fullScreen),
      scrollWheelZoom: Boolean(fullScreen),
    });
    instanceRef.current = ctrl;
    fitKeyRef.current = '';

    if (interactive) {
      ctrl.map.on('click', event => {
        const nearest = findNearestLandmark(event.latlng.lat, event.latlng.lng);
        if (nearest) onLandmarkClickRef.current?.(nearest.name);
      });
    }

    const rafId = requestAnimationFrame(() => {
      try {
        ctrl.map.invalidateSize({ animate: false });
      } catch {
        // Ignore if destroyed
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      ctrl.destroy();
      instanceRef.current = null;
    };
  }, [mapElRef, interactive, fullScreen]);

  useEffect(() => {
    const ctrl = instanceRef.current;
    if (!ctrl) return;
    const { L, layerGroup, map } = ctrl;
    layerGroup.clearLayers();

    const safePickup = toCorridorLatLng(pickupPin || { name: pickupName || 'Valencia City Plaza' });
    const safeDrop = toCorridorLatLng(dropoffPin || { name: dropoffName || 'Malaybalay Public Market' });

    if (showRoute) {
      L.polyline([safePickup, safeDrop], {
        color: '#ffffff',
        weight: 6,
        opacity: 0.9,
      }).addTo(layerGroup);
      L.polyline([safePickup, safeDrop], {
        color: '#2563eb',
        weight: 3.5,
        opacity: 0.95,
        dashArray: interactive ? '6 5' : undefined,
      }).addTo(layerGroup);
    }

    nearbyUnits.forEach(unit => {
      const coords = toCorridorLatLng(unit);
      const icon = L.divIcon({
        className: 'buktramco-pin',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        html: `<div style="width:24px;height:24px;border-radius:9999px;background:#ffffff;border:1.5px solid #2563eb;box-shadow:0 2px 5px rgba(0,0,0,0.22);display:flex;align-items:center;justify-content:center;font-size:12px;">🚕</div>`,
      });
      L.marker(coords, { icon })
        .bindTooltip(escapeHtml(`${unit.id} · ${unit.model || 'EV Taxi'}`))
        .addTo(layerGroup);
    });

    if (interactive) {
      const displayLandmarks = landmarks.length ? landmarks : PILOT_LANDMARKS;
      displayLandmarks.forEach(pin => {
        const coords = toCorridorLatLng(pin);
        const isPickup = pickupName.toLowerCase().includes(pin.name.toLowerCase());
        const isDrop = dropoffName.toLowerCase().includes(pin.name.toLowerCase());
        if (!fullScreen && !isPickup && !isDrop) return;
        const label = fullScreen ? escapeHtml(pin.name) : escapeHtml(pin.name.split(' ')[0]);

        const html = isPickup || isDrop
          ? `<div style="display:inline-flex;align-items:center;gap:4px;border-radius:9999px;border:2px solid #fff;padding:3px 9px;font-size:10.5px;font-weight:800;color:#fff;background:${isPickup ? '#2563eb' : '#f59e0b'};box-shadow:0 2px 7px rgba(0,0,0,0.28);white-space:nowrap;"><span style="width:5px;height:5px;border-radius:9999px;background:#fff;"></span>${label}</div>`
          : `<div style="display:inline-flex;align-items:center;gap:4px;border-radius:9999px;border:1.5px solid #e2e8f0;padding:2px 7px;font-size:9.5px;font-weight:700;color:#334155;background:rgba(255,255,255,0.96);box-shadow:0 1px 4px rgba(0,0,0,0.16);white-space:nowrap;"><span style="width:5px;height:5px;border-radius:9999px;background:#2563eb;"></span>${label}</div>`;

        const marker = L.marker(coords, {
          icon: L.divIcon({
            className: 'buktramco-pin',
            iconSize: fullScreen ? [120, 24] : isPickup || isDrop ? [78, 22] : [68, 20],
            iconAnchor: fullScreen ? [60, 12] : isPickup || isDrop ? [39, 11] : [34, 10],
            html,
          }),
          zIndexOffset: isPickup || isDrop ? 500 : 10,
        }).addTo(layerGroup);

        marker.on('click', e => {
          L.DomEvent.stopPropagation(e);
          onLandmarkClickRef.current?.(pin.name);
        });
      });
    } else {
      const pickupIcon = L.divIcon({
        className: 'buktramco-pin',
        iconSize: [64, 22],
        iconAnchor: [32, 11],
        html: '<div style="display:inline-flex;align-items:center;gap:4px;border-radius:9999px;border:2px solid #fff;background:#2563eb;padding:2px 8px;font-size:10px;font-weight:800;color:#fff;box-shadow:0 2px 7px rgba(0,0,0,0.28);">Pickup</div>',
      });
      const dropIcon = L.divIcon({
        className: 'buktramco-pin',
        iconSize: [58, 22],
        iconAnchor: [29, 11],
        html: '<div style="display:inline-flex;align-items:center;gap:4px;border-radius:9999px;border:2px solid #fff;background:#f59e0b;padding:2px 8px;font-size:10px;font-weight:800;color:#fff;box-shadow:0 2px 7px rgba(0,0,0,0.28);">Drop</div>',
      });
      L.marker(safePickup, { icon: pickupIcon }).addTo(layerGroup);
      L.marker(safeDrop, { icon: dropIcon }).addTo(layerGroup);
    }

    const fitPoints = [safePickup, safeDrop];
    if (assignedUnit) {
      const unitCoords = toCorridorLatLng(assignedUnit);
      fitPoints.push(unitCoords);
      const unitIcon = L.divIcon({
        className: 'buktramco-pin',
        iconSize: [56, 24],
        iconAnchor: [28, 12],
        html: `<div style="position:relative;display:inline-flex;align-items:center;gap:3px;border-radius:9999px;border:2px solid #fff;background:#0284c7;padding:2px 8px;font-size:10px;font-weight:800;color:#fff;box-shadow:0 3px 9px rgba(0,0,0,0.3);"><span style="position:absolute;inset:-5px;border-radius:9999px;border:2px solid rgba(56,189,248,0.6);animation:ping 1.5s infinite;"></span>${escapeHtml(assignedUnit.id)}</div>`,
      });
      L.marker(unitCoords, { icon: unitIcon, zIndexOffset: 700 })
        .bindTooltip(escapeHtml(`${assignedUnit.id} · Last location`))
        .addTo(layerGroup);
    }

    const fitKey = `${safePickup.join(',')}|${safeDrop.join(',')}|${interactive}|${fullScreen}`;
    if (fitKeyRef.current !== fitKey) {
      fitKeyRef.current = fitKey;
      map.fitBounds(fitPoints, {
        animate: false,
        paddingTopLeft: fullScreen ? [68, 56] : [44, 48],
        paddingBottomRight: fullScreen ? [68, 56] : [44, 44],
        maxZoom: 14,
      });
    }
  }, [pickupName, dropoffName, pickupPin, dropoffPin, interactive, landmarks, nearbyUnits, assignedUnit, showRoute, fullScreen]);
}

function FullScreenCorridorOverlay({
  onClose,
  pickupName,
  dropoffName,
  pickupPin,
  dropoffPin,
  interactive,
  pinTarget,
  onPinTargetChange,
  onLandmarkClick,
  onUseGps,
  landmarks,
  nearbyUnits,
  assignedUnit,
  distanceKm,
  overlayBanner,
  showRoute,
}) {
  const fullMapElRef = useRef(null);

  useCorridorMapInstance(fullMapElRef, {
    pickupName,
    dropoffName,
    pickupPin,
    dropoffPin,
    interactive,
    landmarks,
    nearbyUnits,
    assignedUnit,
    showRoute,
    fullScreen: true,
    onLandmarkClick,
  });

  const dialogRef = useRef(null);
  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const content = (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Full screen corridor map"
      className="fixed inset-0 z-[999] m-0 h-dvh w-full max-h-none max-w-none flex flex-col border-0 bg-slate-100 p-0"
    >
      {/* Top Floating Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3.5 pb-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] shadow-xs backdrop-blur-md">
        {interactive ? (
          <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-slate-200 bg-slate-50 p-0.5">
            {[
              { id: 'pickup', label: 'Pickup', dot: 'bg-[#2563eb]' },
              { id: 'dropoff', label: 'Drop-off', dot: 'bg-amber-500' },
            ].map(mode => {
              const active = pinTarget === mode.id;
              return (
                <button
                  type="button"
                  key={mode.id} aria-pressed={active}
                  onClick={() => onPinTargetChange?.(mode.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer',
                    active ? 'bg-[#2563eb] text-white shadow-2xs' : 'text-slate-600 hover:bg-white',
                  )}
                >
                  <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', active ? 'bg-white' : mode.dot)} />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-emerald-500" />
            <span className="truncate text-sm font-bold text-[#0b1f3a]">
              {overlayBanner || 'Live Corridor Map'}
            </span>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1.5">
          {distanceKm > 0 && (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#eff6ff] px-2.5 py-1 text-xs font-bold text-[#2563eb] tabular-nums">
              {distanceKm} km
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit full screen map"
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 text-xs font-bold text-[#0b1f3a] shadow-2xs transition hover:bg-slate-100 cursor-pointer"
          >
            <Minimize2 size={13} />
            <span className="hidden sm:inline">Exit</span>
            <X size={13} className="sm:hidden" />
          </button>
        </div>
      </div>

      {/* Full Screen Map Container */}
      <div className="relative flex-1 min-h-0">
        <div ref={fullMapElRef} className="h-full w-full" />

        {interactive && onUseGps && (
          <button
            type="button"
            onClick={onUseGps}
            className="absolute right-3.5 top-3.5 z-[400] inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3.5 py-2 text-xs font-bold text-[#0b1f3a] shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95 cursor-pointer"
          >
            <LocateFixed size={14} className="text-[#2563eb]" />
            <span>My GPS</span>
          </button>
        )}
      </div>

      {/* Clean Bottom Route Card */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-4 pb-[calc(0.85rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-8px_rgba(11,31,58,0.12)]">
        <div className="mx-auto flex max-w-[520px] items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1 text-xs">
            <div className="flex items-center gap-2 truncate">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2563eb]" />
              <span className="truncate font-bold text-[#0b1f3a]">{pickupName || 'Select pickup'}</span>
            </div>
            <div className="flex items-center gap-2 truncate">
              <MapPin size={12} className="shrink-0 text-amber-500" fill="currentColor" />
              <span className="truncate font-semibold text-slate-600">{dropoffName || 'Tap a pin to set drop-off'}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#1d4ed8] cursor-pointer"
          >
            <Check size={14} />
            <span>{interactive ? 'Done' : 'Back'}</span>
          </button>
        </div>
      </div>
    </dialog>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
}

/**
 * Interactive OpenStreetMap + Leaflet corridor map shared across Passenger
 * booking/tracking and Driver active-ride views. Includes 1-tap Full Screen mode.
 */
export default function CorridorMap({
  pickupName = '',
  dropoffName = '',
  pickupPin,
  dropoffPin,
  interactive = false,
  pinTarget = 'dropoff',
  onPinTargetChange,
  onLandmarkClick,
  onUseGps,
  landmarks = [],
  nearbyUnits = [],
  assignedUnit = null,
  distanceKm,
  overlayBanner,
  heightClass = 'h-[195px]',
  showRoute = true,
}) {
  const mapElRef = useRef(null);
  const [fullScreen, setFullScreen] = useState(false);

  useCorridorMapInstance(mapElRef, {
    pickupName,
    dropoffName,
    pickupPin,
    dropoffPin,
    interactive,
    landmarks,
    nearbyUnits,
    assignedUnit,
    showRoute,
    fullScreen: false,
    onLandmarkClick,
  });

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        {!interactive && overlayBanner && (
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-white px-3 py-2">
            <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[#0b1f3a]">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />
              <span className="truncate">{overlayBanner}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {distanceKm > 0 && (
                <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#1d4ed8] tabular-nums">
                  {distanceKm} km
                </span>
              )}
              <button
                type="button"
                onClick={() => setFullScreen(true)}
                title="Expand map full screen"
                aria-label="Expand map full screen"
                className="inline-flex h-9 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 text-[10.5px] font-semibold text-[#0b1f3a] transition hover:bg-slate-100 cursor-pointer"
              >
                <Maximize2 size={11} className="text-[#2563eb]" />
                <span>Full</span>
              </button>
            </div>
          </div>
        )}

        <div className={cn('relative w-full select-none bg-slate-100', heightClass)}>
          <div ref={mapElRef} className="h-full w-full" />

          {interactive && (
            <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-[400] flex items-center justify-between gap-2">
              <div className="pointer-events-auto inline-flex shrink-0 items-center gap-0.5 rounded-full border border-slate-200/90 bg-white/95 p-0.5 shadow-sm backdrop-blur-sm">
                {[
                  { id: 'pickup', label: 'Pickup', dot: 'bg-[#2563eb]' },
                  { id: 'dropoff', label: 'Drop-off', dot: 'bg-amber-500' },
                ].map(mode => {
                  const active = pinTarget === mode.id;
                  return (
                    <button
                      type="button"
                      key={mode.id} aria-pressed={active}
                      onClick={() => onPinTargetChange?.(mode.id)}
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                        active ? 'bg-[#2563eb] text-white' : 'text-slate-600 hover:bg-slate-100',
                      )}
                    >
                      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', active ? 'bg-white' : mode.dot)} />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setFullScreen(true)}
                title="Expand map full screen"
                aria-label="Expand map full screen"
                className="pointer-events-auto inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/95 px-2.5 text-[11px] font-semibold text-[#0b1f3a] shadow-sm backdrop-blur-sm transition hover:bg-white active:scale-95 cursor-pointer"
              >
                <Maximize2 size={11} className="text-[#2563eb]" />
                <span className="max-[420px]:hidden">Full screen</span>
              </button>
            </div>
          )}

          {interactive && distanceKm > 0 && (
            <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] whitespace-nowrap rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0b1f3a] shadow-sm backdrop-blur-sm tabular-nums">
              {distanceKm} km route
            </span>
          )}

          {!interactive && !overlayBanner && (
            <button
              type="button"
              onClick={() => setFullScreen(true)}
              title="Expand map full screen"
              aria-label="Expand map full screen"
              className="absolute right-2.5 top-2.5 z-[400] inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0b1f3a] shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95 cursor-pointer"
            >
              <Maximize2 size={11} className="text-[#2563eb]" />
              <span className="max-[420px]:hidden">Full screen</span>
            </button>
          )}

          {interactive && onUseGps && (
            <button
              type="button"
              onClick={onUseGps}
              title="Use current GPS for pickup"
              className="absolute bottom-2.5 right-2.5 z-[400] inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#0b1f3a] shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95 cursor-pointer"
            >
              <LocateFixed size={13} className="text-[#2563eb]" />
              <span>My GPS</span>
            </button>
          )}
        </div>
      </div>

      {fullScreen && (
        <FullScreenCorridorOverlay
          onClose={() => setFullScreen(false)}
          pickupName={pickupName}
          dropoffName={dropoffName}
          pickupPin={pickupPin}
          dropoffPin={dropoffPin}
          interactive={interactive}
          pinTarget={pinTarget}
          onPinTargetChange={onPinTargetChange}
          onLandmarkClick={onLandmarkClick}
          onUseGps={onUseGps}
          landmarks={landmarks}
          nearbyUnits={nearbyUnits}
          assignedUnit={assignedUnit}
          distanceKm={distanceKm}
          overlayBanner={overlayBanner}
          showRoute={showRoute}
        />
      )}
    </>
  );
}
