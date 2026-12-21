/**
 * Spatial & Maps Integration Service (PostGIS-compatible Haversine + Optional OSRM routing)
 * Coordinates cover Bukidnon Sayre Highway pilot corridor & proposed Phase II municipalities.
 */

export const BUKIDNON_LANDMARKS = [
  { name: 'Valencia City Plaza', municipality: 'Valencia City', lat: 7.9064, lng: 125.0942, mapX: 62, mapY: 48, kmMarker: 0 },
  { name: 'Valencia Public Market', municipality: 'Valencia City', lat: 7.9041, lng: 125.0928, mapX: 66, mapY: 52, kmMarker: 2 },
  { name: 'Valencia Charging Hub', municipality: 'Valencia City', lat: 7.9012, lng: 125.0985, mapX: 70, mapY: 55, kmMarker: 3 },
  { name: 'Lumbo', municipality: 'Valencia City', lat: 7.8935, lng: 125.0890, mapX: 60, mapY: 58, kmMarker: 4 },
  { name: 'San Carlos', municipality: 'Valencia City', lat: 7.9320, lng: 125.1095, mapX: 72, mapY: 44, kmMarker: 9 },
  { name: 'Valencia - Hagkol', municipality: 'Valencia City', lat: 7.9110, lng: 125.1190, mapX: 78, mapY: 52, kmMarker: 6 },
  { name: 'Aglayan', municipality: 'Malaybalay City', lat: 8.0422, lng: 125.1342, mapX: 52, mapY: 35, kmMarker: 14 },
  { name: 'Casisang', municipality: 'Malaybalay City', lat: 8.1325, lng: 125.1255, mapX: 35, mapY: 22, kmMarker: 21 },
  { name: 'Malaybalay Terminal', municipality: 'Malaybalay City', lat: 8.1510, lng: 125.1288, mapX: 44, mapY: 28, kmMarker: 23 },
  { name: 'Malaybalay Public Market', municipality: 'Malaybalay City', lat: 8.1575, lng: 125.1278, mapX: 42, mapY: 25, kmMarker: 24 },
  { name: 'Malaybalay Plaza', municipality: 'Malaybalay City', lat: 8.1578, lng: 125.1269, mapX: 40, mapY: 24, kmMarker: 24 },
  { name: 'Sumpong', municipality: 'Malaybalay City', lat: 8.1690, lng: 125.1180, mapX: 34, mapY: 18, kmMarker: 27 },
  { name: 'Maramag Depot', municipality: 'Maramag', lat: 7.7633, lng: 125.0047, mapX: 40, mapY: 70, kmMarker: -12 },
  { name: 'Don Carlos Poblacion', municipality: 'Don Carlos', lat: 7.6836, lng: 124.9964, mapX: 34, mapY: 82, kmMarker: -22 },
  { name: 'Quezon Crossing', municipality: 'Quezon', lat: 7.7306, lng: 125.0989, mapX: 56, mapY: 78, kmMarker: -18 },
];

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = d => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function resolveCoordinates(labelOrCoords) {
  if (labelOrCoords && typeof labelOrCoords === 'object' && Number.isFinite(Number(labelOrCoords.lat)) && Number.isFinite(Number(labelOrCoords.lng))) {
    return {
      lat: Number(labelOrCoords.lat),
      lng: Number(labelOrCoords.lng),
      mapX: latLngToMapPercent(Number(labelOrCoords.lat), Number(labelOrCoords.lng)).mapX,
      mapY: latLngToMapPercent(Number(labelOrCoords.lat), Number(labelOrCoords.lng)).mapY,
    };
  }
  const text = String(labelOrCoords || '').trim();
  const coordMatch = text.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    return { lat, lng, ...latLngToMapPercent(lat, lng) };
  }
  const found = BUKIDNON_LANDMARKS.find(l => text.toLowerCase().includes(l.name.toLowerCase()));
  if (found) return { lat: found.lat, lng: found.lng, mapX: found.mapX, mapY: found.mapY };
  if (/malaybalay/i.test(text)) return { lat: 8.1510, lng: 125.1288, mapX: 44, mapY: 28 };
  return { lat: 7.9064, lng: 125.0942, mapX: 62, mapY: 48 };
}

export function latLngToMapPercent(lat, lng) {
  // Bounds around Valencia <-> Malaybalay <-> Maramag corridor
  const minLat = 7.65;
  const maxLat = 8.20;
  const minLng = 124.95;
  const maxLng = 125.18;
  const normY = 100 - ((lat - minLat) / (maxLat - minLat)) * 100;
  const normX = ((lng - minLng) / (maxLng - minLng)) * 100;
  return {
    mapX: Math.max(8, Math.min(92, Math.round(normX))),
    mapY: Math.max(8, Math.min(92, Math.round(normY))),
  };
}

export async function computeRoutePreview(pickupLabel, dropoffLabel) {
  const from = resolveCoordinates(pickupLabel);
  const to = resolveCoordinates(dropoffLabel);
  const osrmUrl = (process.env.OSRM_BASE_URL || '').trim();

  if (osrmUrl) {
    try {
      const res = await fetch(`${osrmUrl}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`);
      if (res.ok) {
        const json = await res.json();
        const route = json.routes?.[0];
        if (route) {
          return {
            provider: 'osrm',
            from,
            to,
            distanceKm: Math.max(2, Math.round(route.distance / 1000)),
            durationMin: Math.max(4, Math.round(route.duration / 60)),
            steps: [
              `Depart ${pickupLabel}`,
              'Follow Sayre Highway / local arterial corridor',
              `Arrive at ${dropoffLabel}`,
            ],
          };
        }
      }
    } catch {
      // Fallback cleanly to corridor geometry
    }
  }

  const straight = haversineKm(from.lat, from.lng, to.lat, to.lng);
  const roadDistanceKm = Math.max(3, Math.round(straight * 1.18));
  const durationMin = Math.max(5, Math.round(roadDistanceKm * 2.1));

  return {
    provider: 'bukidnon-corridor-postgis-ready',
    from,
    to,
    distanceKm: roadDistanceKm,
    durationMin,
    steps: [
      `Pickup at ${pickupLabel}`,
      roadDistanceKm > 12 ? 'Proceed along Sayre Highway EV corridor' : 'Proceed via municipal arterial road',
      `Drop-off at ${dropoffLabel}`,
    ],
  };
}
