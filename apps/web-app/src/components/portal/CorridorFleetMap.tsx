import React, { useEffect, useRef } from 'react';
import { LocateFixed, MapPinned } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { createCorridorLeafletMap, escapeHtml } from '@/lib/leafletMap';
import { cn, CORRIDOR_CENTER, toCorridorLatLng } from '@/lib/utils';

const FLEET_COLOR_HEX = {
  available: '#059669',
  'on-trip': '#0284c7',
  assigned: '#0284c7',
  charging: '#f59e0b',
  'low-battery': '#e11d48',
  maintenance: '#e11d48',
  offline: '#64748b',
};

/**
 * Interactive OpenStreetMap + Leaflet fleet map shared between Admin Dashboard
 * and Dispatch Web System showing real Bukidnon Sayre Highway EV locations
 * and charging hubs.
 */
export default function CorridorFleetMap({
  fleet = [],
  chargingStations = [],
  tall = false,
  title = 'Live fleet overview',
  description = 'OpenStreetMap · Sayre Highway corridor & charging hubs',
  badgeText = 'Telemetry active',
  rightTag,
}: {
  fleet?: any[];
  chargingStations?: any[];
  tall?: boolean;
  title?: string;
  description?: string;
  badgeText?: string;
  rightTag?: React.ReactNode;
}) {
  const mapElRef = useRef(null);
  const instanceRef = useRef(null);
  const fittedInitialRef = useRef(false);

  useEffect(() => {
    if (!mapElRef.current) return undefined;
    const ctrl = createCorridorLeafletMap(mapElRef.current, {
      center: CORRIDOR_CENTER,
      zoom: 11,
      zoomControl: true,
      scrollWheelZoom: false,
    });
    instanceRef.current = ctrl;
    fittedInitialRef.current = false;
    return () => {
      ctrl.destroy();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctrl = instanceRef.current;
    if (!ctrl) return;
    const { L, layerGroup, map } = ctrl;
    layerGroup.clearLayers();

    const boundsPoints = [];

    chargingStations.forEach(st => {
      const coords = toCorridorLatLng(st);
      boundsPoints.push(coords);
      const icon = L.divIcon({
        className: 'buktramco-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:28px;height:28px;border-radius:9px;background:#f59e0b;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:800;">⚡</div>`,
      });
      const marker = L.marker(coords, { icon, zIndexOffset: 50 }).addTo(layerGroup);
      marker.bindTooltip(`${st.name} · ${st.availableBays}/${st.totalBays} bays`, { direction: 'top', offset: [0, -10] });
      marker.bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;line-height:1.4"><strong>${escapeHtml(st.name)}</strong><br/>Bays Free: <b>${escapeHtml(st.availableBays)}/${escapeHtml(st.totalBays)}</b><br/>Rate: ₱${escapeHtml(st.pricePerKwh)}/kWh</div>`
      );
    });

    fleet.forEach(v => {
      const coords = toCorridorLatLng(v);
      boundsPoints.push(coords);
      const bg = FLEET_COLOR_HEX[v.status] || FLEET_COLOR_HEX.offline;
      const isLiveTrip = v.status === 'on-trip' || v.status === 'assigned';
      const ring = isLiveTrip
        ? '<span style="position:absolute;inset:-5px;border-radius:9999px;border:2px solid rgba(2,132,199,0.55);animation:ping 1.6s cubic-bezier(0,0,0.2,1) infinite;"></span>'
        : '';
      const icon = L.divIcon({
        className: 'buktramco-pin',
        iconSize: [44, 28],
        iconAnchor: [22, 22],
        html: `<div style="position:relative;display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:9999px;background:${bg};border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);color:#fff;font-size:10px;font-weight:800;white-space:nowrap;">${ring}<span>${escapeHtml(v.id)}</span></div>`,
      });
      const marker = L.marker(coords, { icon, zIndexOffset: 250 }).addTo(layerGroup);
      marker.bindTooltip(`${v.id} · ${v.battery}% · ${v.rangeKm} km · ${v.driver}`, { direction: 'top', offset: [0, -10] });
      marker.bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;line-height:1.45"><strong>${escapeHtml(v.id)} (${escapeHtml(v.plateNo || 'EV')})</strong><br/>Driver: ${escapeHtml(v.driver || 'Unassigned')}<br/>Status: <b>${escapeHtml(v.status)}</b><br/>Battery: <b>${escapeHtml(v.battery)}%</b> (${escapeHtml(v.rangeKm)} km)<br/><span style="color:#64748b;font-size:10px">${coords[0].toFixed(4)}, ${coords[1].toFixed(4)}</span></div>`
      );
    });

    if (!fittedInitialRef.current && boundsPoints.length >= 2) {
      map.fitBounds(boundsPoints, { padding: [34, 34], maxZoom: 13 });
      fittedInitialRef.current = true;
    }
  }, [fleet, chargingStations]);

  const handleRecenter = () => {
    const ctrl = instanceRef.current;
    if (!ctrl) return;
    const pts = [
      ...chargingStations.map(toCorridorLatLng),
      ...fleet.map(toCorridorLatLng),
    ];
    if (pts.length >= 2) {
      ctrl.map.fitBounds(pts, { padding: [34, 34], maxZoom: 13 });
    } else {
      ctrl.map.setView(CORRIDOR_CENTER, 11);
    }
  };

  return (
    <Card className="admin-surface-card flex flex-col">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2c63ea]">
            <MapPinned size={17} />
          </div>
          <div>
            <CardTitle className="text-[#0b1f3a]">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
        {rightTag ? (
          <span className="rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-semibold text-[#2c63ea]">
            {rightTag}
          </span>
        ) : (
          <Badge variant="success" className="gap-1.5 font-semibold">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-600" />
            {badgeText}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="flex-1 pt-4">
        <div className={cn('relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100', tall ? 'h-[480px]' : 'h-[296px]')}>
          <div ref={mapElRef} className="h-full w-full" />

          {/* Re-center Button */}
          <button
            type="button"
            onClick={handleRecenter}
            title="Fit Valencia ↔ Malaybalay fleet in view"
            className="absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#0b1f3a] shadow-sm backdrop-blur-sm transition hover:bg-white cursor-pointer"
          >
            <LocateFixed size={13} className="text-[#2c63ea]" />
            Reset View
          </button>

          {/* Legend */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-[10.5px] font-semibold text-slate-600 shadow-sm backdrop-blur-sm">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-600" />Available</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-600" />On trip</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" />Charging</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-500" />Attention</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
