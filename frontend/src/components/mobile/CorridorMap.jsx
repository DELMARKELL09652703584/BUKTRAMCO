import React, { useEffect, useRef } from 'react';
import { LocateFixed } from 'lucide-react';
import { createCorridorLeafletMap, escapeHtml } from '@/lib/leafletMap.js';
import { cn, CORRIDOR_CENTER, findNearestLandmark, PILOT_LANDMARKS, toCorridorLatLng } from '@/lib/utils.js';

/**
 * Interactive OpenStreetMap + Leaflet corridor map shared across Passenger
 * booking/tracking and Driver active-ride views. Preserves click-to-pin pickup/dropoff
 * selection, live route polyline, nearby EV icons, and real-time assigned EV tracking.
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
  heightClass = 'h-[154px]',
  showRoute = true,
}) {
  const mapElRef = useRef(null);
  const instanceRef = useRef(null);
  const onLandmarkClickRef = useRef(onLandmarkClick);

  useEffect(() => {
    onLandmarkClickRef.current = onLandmarkClick;
  }, [onLandmarkClick]);

  const fitKeyRef = useRef('');

  useEffect(() => {
    if (!mapElRef.current) return undefined;
    const ctrl = createCorridorLeafletMap(mapElRef.current, {
      center: CORRIDOR_CENTER,
      zoom: 12,
      zoomControl: false,
      scrollWheelZoom: false,
    });
    instanceRef.current = ctrl;
    fitKeyRef.current = '';

    if (interactive) {
      ctrl.map.on('click', event => {
        const nearest = findNearestLandmark(event.latlng.lat, event.latlng.lng);
        if (nearest) onLandmarkClickRef.current?.(nearest.name);
      });
    }

    return () => {
      ctrl.destroy();
      instanceRef.current = null;
    };
  }, [interactive]);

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
        color: '#184a3a',
        weight: 3.5,
        opacity: 0.95,
        dashArray: interactive ? '6 5' : undefined,
      }).addTo(layerGroup);
    }

    nearbyUnits.forEach(unit => {
      const coords = toCorridorLatLng(unit);
      const icon = L.divIcon({
        className: 'buktramco-pin',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        html: `<div style="width:22px;height:22px;border-radius:9999px;background:#ffffff;border:1.5px solid #184a3a;box-shadow:0 2px 5px rgba(0,0,0,0.22);display:flex;align-items:center;justify-content:center;font-size:11px;">🚕</div>`,
      });
      L.marker(coords, { icon })
        .bindTooltip(`${unit.id} · ${unit.model || 'EV Taxi'}`)
        .addTo(layerGroup);
    });

    if (interactive) {
      const displayLandmarks = landmarks.length ? landmarks : PILOT_LANDMARKS;
      displayLandmarks.forEach(pin => {
        const coords = toCorridorLatLng(pin);
        const isPickup = pickupName.toLowerCase().includes(pin.name.toLowerCase());
        const isDrop = dropoffName.toLowerCase().includes(pin.name.toLowerCase());
        const shortName = escapeHtml(pin.name.split(' ')[0]);

        const html = isPickup || isDrop
          ? `<div style="display:inline-flex;align-items:center;gap:4px;border-radius:9999px;border:2px solid #fff;padding:2px 8px;font-size:10px;font-weight:800;color:#fff;background:${isPickup ? '#147451' : '#f59e0b'};box-shadow:0 2px 7px rgba(0,0,0,0.28);white-space:nowrap;"><span style="width:5px;height:5px;border-radius:9999px;background:#fff;"></span>${shortName}</div>`
          : `<div style="display:inline-flex;align-items:center;gap:4px;border-radius:9999px;border:1.5px solid #c3dad1;padding:2px 6px;font-size:9px;font-weight:700;color:#1d473d;background:rgba(255,255,255,0.95);box-shadow:0 1px 4px rgba(0,0,0,0.16);white-space:nowrap;"><span style="width:5px;height:5px;border-radius:9999px;background:#4b7c6d;"></span>${shortName}</div>`;

        const marker = L.marker(coords, {
          icon: L.divIcon({
            className: 'buktramco-pin',
            iconSize: isPickup || isDrop ? [74, 22] : [64, 20],
            iconAnchor: isPickup || isDrop ? [37, 11] : [32, 10],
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
        html: '<div style="display:inline-flex;align-items:center;gap:4px;border-radius:9999px;border:2px solid #fff;background:#147451;padding:2px 8px;font-size:10px;font-weight:800;color:#fff;box-shadow:0 2px 7px rgba(0,0,0,0.28);">Pickup</div>',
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
        .bindTooltip(`${assignedUnit.id} Live GPS`)
        .addTo(layerGroup);
    }

    const fitKey = `${safePickup.join(',')}|${safeDrop.join(',')}|${interactive}`;
    if (fitKeyRef.current !== fitKey) {
      fitKeyRef.current = fitKey;
      map.fitBounds(fitPoints, { padding: [26, 26], maxZoom: 14 });
    }
  }, [pickupName, dropoffName, pickupPin, dropoffPin, interactive, landmarks, nearbyUnits, assignedUnit, showRoute]);

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-950/[0.08] bg-white shadow-xs">
      {interactive ? (
        <div className="flex items-center justify-between gap-2 border-b border-emerald-950/[0.06] bg-white px-3 py-1.5">
          <div className="inline-flex items-center gap-0.5 rounded-full bg-[#f1f6f4] p-0.5">
            {[
              { id: 'pickup', label: 'Pickup pin', dot: 'bg-emerald-600' },
              { id: 'dropoff', label: 'Drop pin', dot: 'bg-amber-500' },
            ].map(mode => {
              const active = pinTarget === mode.id;
              return (
                <button
                  type="button"
                  key={mode.id}
                  onClick={() => onPinTargetChange?.(mode.id)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors cursor-pointer',
                    active ? 'bg-[#184a3a] text-white shadow-xs' : 'text-[#4c6f65] hover:bg-[#e5f1ec]',
                  )}
                >
                  <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-white' : mode.dot)} />
                  {mode.label}
                </button>
              );
            })}
          </div>
          {distanceKm > 0 && (
            <span className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-[10px] font-extrabold text-[#144736] tabular-nums">
              {distanceKm} km route
            </span>
          )}
        </div>
      ) : (
        overlayBanner && (
          <div className="flex items-center justify-between gap-2 border-b border-emerald-950/[0.06] bg-white px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-1.5 text-[10.5px] font-bold text-[#144736]">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />
              <span className="truncate">{overlayBanner}</span>
            </div>
            {distanceKm > 0 && (
              <span className="shrink-0 rounded-full bg-[#e8f5ef] px-2 py-0.5 text-[10px] font-extrabold text-[#144736] tabular-nums">
                {distanceKm} km
              </span>
            )}
          </div>
        )
      )}

      <div className={cn('relative w-full select-none bg-[#e6efe9]', heightClass)}>
        <div ref={mapElRef} className="h-full w-full" />

        {interactive && onUseGps && (
          <button
            type="button"
            onClick={onUseGps}
            title="Use current browser GPS for pickup"
            className="absolute bottom-2.5 right-2.5 z-[400] inline-flex items-center gap-1 rounded-full border border-emerald-950/10 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#184a3a] shadow-md transition hover:bg-white active:scale-95 cursor-pointer"
          >
            <LocateFixed size={12} className="text-emerald-600" />
            <span>GPS</span>
          </button>
        )}
      </div>
    </div>
  );
}
