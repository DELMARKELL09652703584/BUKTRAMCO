import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CORRIDOR_CENTER, PILOT_LANDMARKS } from './utils.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SAYRE_HIGHWAY_PATH = PILOT_LANDMARKS.map(lm => [lm.lat, lm.lng]);

/**
 * Mounts an interactive OpenStreetMap + Leaflet map centered on the
 * Valencia City <-> Malaybalay City Sayre Highway corridor with ResizeObserver
 * invalidation and clean lifecycle disposal.
 */
export function createCorridorLeafletMap(container, {
  center = CORRIDOR_CENTER,
  zoom = 11,
  zoomControl = true,
  scrollWheelZoom = false,
  showCorridorLine = true,
} = {}) {
  const map = L.map(container, {
    center,
    zoom,
    zoomControl,
    zoomAnimation: false,
    markerZoomAnimation: false,
    fadeAnimation: false,
    scrollWheelZoom,
    attributionControl: true,
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap',
    maxZoom: 19,
  }).on('tileerror', () => container.classList.add('ev-map-fallback'))
    .on('tileload', () => container.classList.remove('ev-map-fallback')).addTo(map);

  if (showCorridorLine) {
    L.polyline(SAYRE_HIGHWAY_PATH, {
      color: '#2563eb',
      weight: 3,
      opacity: 0.36,
      dashArray: '6 6',
    }).addTo(map);
  }

  const layerGroup = L.layerGroup().addTo(map);

  let resizeObserver = null;
  const invalidate = () => {
    try {
      map.invalidateSize({ animate: false });
    } catch {
      // Map already destroyed
    }
  };
  const timer = setTimeout(invalidate, 120);

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(invalidate);
    resizeObserver.observe(container);
  }

  return {
    map,
    layerGroup,
    L,
    destroy() {
      clearTimeout(timer);
      if (resizeObserver) resizeObserver.disconnect();
      map.stop();
      map.remove();
    },
  };
}
