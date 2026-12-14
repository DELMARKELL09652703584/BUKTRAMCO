import React from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils.js';

/**
 * Shared light cartographic EV corridor map used across Passenger booking/tracking
 * and Driver active-ride views. Renders Sayre Highway, pilot landmark pins, curved
 * route lines, nearby EV icons, and live assigned unit tracking without pin overlap.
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
  const safePickup = pickupPin || { x: 62, y: 48, name: 'Valencia City Plaza' };
  const safeDrop = dropoffPin || { x: 42, y: 25, name: 'Malaybalay Public Market' };
  const midX = (safePickup.x + safeDrop.x) / 2;
  const midY = Math.max(10, (safePickup.y + safeDrop.y) / 2 - 9);
  const routePath = `M ${safePickup.x} ${safePickup.y} Q ${midX} ${midY} ${safeDrop.x} ${safeDrop.y}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-950/[0.08] bg-white shadow-xs">
      {/* Clean top map control bar — prevents overlapping top landmarks */}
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

      <div className={cn('relative w-full select-none bg-[#ecf3ef]', heightClass)}>
        {/* Stylized Bukidnon Corridor SVG Cartography */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          <rect width="100" height="100" fill="#edf3f0" />

          {/* Soft agricultural & valley blocks */}
          <path d="M 0 0 L 36 0 C 31 18, 19 26, 0 34 Z" fill="#d9ece1" />
          <path d="M 75 34 C 86 30, 94 42, 100 54 L 100 100 L 72 100 C 66 80, 68 55, 75 34 Z" fill="#dceee4" />
          <circle cx="52" cy="74" r="13" fill="#e1f0e7" />

          {/* Pulangi river valley curve */}
          <path d="M 8 86 C 30 74, 54 80, 88 93" fill="none" stroke="#cbe3e9" strokeWidth="3.2" strokeLinecap="round" />

          {/* Secondary town road grid */}
          <g stroke="#ffffff" strokeWidth="1.2" opacity="0.9">
            <line x1="10" y1="28" x2="64" y2="28" />
            <line x1="26" y1="6" x2="26" y2="56" />
            <line x1="48" y1="14" x2="48" y2="84" />
            <line x1="42" y1="54" x2="92" y2="54" />
            <line x1="66" y1="30" x2="66" y2="86" />
            <line x1="20" y1="64" x2="84" y2="36" />
          </g>

          {/* Sayre Highway arterial corridor with crisp white casing */}
          <path
            d="M 26 10 C 36 20, 46 30, 56 42 C 63 49, 71 60, 77 78"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path
            d="M 26 10 C 36 20, 46 30, 56 42 C 63 49, 71 60, 77 78"
            fill="none"
            stroke="#f7d98e"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Active Route Arc */}
          {showRoute && (
            <>
              <path
                d={routePath}
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.8"
                strokeLinecap="round"
                opacity="0.95"
              />
              <path
                d={routePath}
                fill="none"
                stroke="#184a3a"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeDasharray={interactive ? '2.6 1.8' : undefined}
              />
            </>
          )}

          {/* Corridor Labels placed outside pin clusters */}
          <text x="5" y="13" fontSize="3.4" fontWeight="800" letterSpacing="0.4" fill="#68887e">
            MALAYBALAY
          </text>
          <text x="71" y="71" fontSize="3.4" fontWeight="800" letterSpacing="0.4" fill="#68887e">
            VALENCIA CITY
          </text>
        </svg>

        {/* Nearby Available EV Cab Markers */}
        {nearbyUnits.map((unit, idx) => (
          <div
            key={unit.id}
            title={`${unit.id} · ${unit.model || 'EV Taxi'}`}
            style={{ left: `${unit.lng}%`, top: `${unit.lat}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          >
            <div
              className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-950/15 bg-white/95 shadow-sm"
              style={{ transform: `rotate(${(idx % 2 === 0 ? -22 : 24)}deg)` }}
            >
              <svg viewBox="0 0 20 12" className="h-3 w-3 text-[#184a3a]">
                <rect x="2" y="2" width="16" height="8" rx="3" fill="currentColor" />
                <rect x="5" y="3.5" width="7" height="5" rx="1.2" fill="#d9f5e8" />
              </svg>
            </div>
          </div>
        ))}

        {/* Interactive Landmarks or Static Origin/Drop Pins */}
        {interactive ? (
          landmarks.slice(0, 7).map((pin, index) => {
            const isPickup = pickupName.toLowerCase().includes(pin.name.toLowerCase());
            const isDrop = dropoffName.toLowerCase().includes(pin.name.toLowerCase());
            const shortName = pin.name.split(' ')[0];
            // Show secondary label only for well-spaced landmarks to prevent cluster overlap
            const showIdleLabel = index === 0 || index === 4 || index === 5;
            return (
              <button
                type="button"
                key={pin.name}
                onClick={() => onLandmarkClick?.(pin.name)}
                title={`${pin.name} (${pin.municipality})`}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className={cn(
                  'group absolute -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-110 cursor-pointer',
                  (isPickup || isDrop) && 'z-20',
                )}
              >
                {isPickup || isDrop ? (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border-2 border-white px-2 py-0.5 text-[9px] font-bold text-white shadow-md',
                      isPickup ? 'bg-[#147451]' : 'bg-amber-500',
                    )}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    {shortName}
                  </span>
                ) : showIdleLabel ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#c3dad1] bg-white/95 px-1.5 py-0.5 text-[8.5px] font-semibold text-[#2d574c] shadow-xs group-hover:border-[#184a3a] group-hover:text-[#184a3a]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#6e998b]" />
                    {shortName}
                  </span>
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center">
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#4b7c6d] shadow-xs group-hover:bg-[#184a3a]" />
                  </span>
                )}
              </button>
            );
          })
        ) : (
          <>
            <div
              style={{ left: `${safePickup.x}%`, top: `${safePickup.y}%` }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            >
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-white bg-[#147451] px-2 py-0.5 text-[9px] font-bold text-white shadow-md">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                Pickup
              </span>
            </div>
            <div
              style={{ left: `${safeDrop.x}%`, top: `${safeDrop.y}%` }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            >
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-white bg-amber-500 px-2 py-0.5 text-[9px] font-bold text-white shadow-md">
                <MapPin size={9} />
                Drop
              </span>
            </div>
          </>
        )}

        {/* Pulsing Live Assigned EV Unit */}
        {assignedUnit && (
          <div
            style={{ left: `${assignedUnit.lng}%`, top: `${assignedUnit.lat}%` }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
          >
            <span className="absolute -inset-1.5 animate-ping rounded-full bg-sky-400/50" />
            <span className="relative inline-flex items-center gap-1 rounded-full border-2 border-white bg-sky-600 px-2 py-0.5 text-[9px] font-extrabold text-white shadow-md">
              {assignedUnit.id}
            </span>
          </div>
        )}

        {/* Floating GPS Crosshair Action */}
        {interactive && onUseGps && (
          <button
            type="button"
            onClick={onUseGps}
            title="Use current browser GPS for pickup"
            className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-full border border-emerald-950/10 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#184a3a] shadow-md transition hover:bg-white active:scale-95 cursor-pointer"
          >
            <LocateFixed size={12} className="text-emerald-600" />
            <span>GPS</span>
          </button>
        )}
      </div>
    </div>
  );
}
