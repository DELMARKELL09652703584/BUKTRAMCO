const LANDMARKS = [
  { name: 'Valencia City Plaza', municipality: 'Valencia City', x: 62, y: 48, kmMarker: 0 },
  { name: 'Valencia Public Market', municipality: 'Valencia City', x: 66, y: 52, kmMarker: 2 },
  { name: 'Valencia Charging Hub', municipality: 'Valencia City', x: 70, y: 55, kmMarker: 3 },
  { name: 'Lumbo', municipality: 'Valencia City', x: 60, y: 58, kmMarker: 4 },
  { name: 'San Carlos', municipality: 'Valencia City', x: 72, y: 44, kmMarker: 9 },
  { name: 'Valencia - Hagkol', municipality: 'Valencia City', x: 78, y: 52, kmMarker: 6 },
  { name: 'Aglayan', municipality: 'Malaybalay City', x: 52, y: 35, kmMarker: 14 },
  { name: 'Casisang', municipality: 'Malaybalay City', x: 35, y: 22, kmMarker: 21 },
  { name: 'Malaybalay Terminal', municipality: 'Malaybalay City', x: 44, y: 28, kmMarker: 23 },
  { name: 'Malaybalay Public Market', municipality: 'Malaybalay City', x: 42, y: 25, kmMarker: 24 },
  { name: 'Malaybalay Plaza', municipality: 'Malaybalay City', x: 40, y: 24, kmMarker: 24 },
  { name: 'Sumpong', municipality: 'Malaybalay City', x: 34, y: 18, kmMarker: 27 },
  { name: 'Maramag Depot', municipality: 'Maramag', x: 40, y: 70, kmMarker: -12 },
  { name: 'Don Carlos Poblacion', municipality: 'Don Carlos', x: 34, y: 82, kmMarker: -22 },
  { name: 'Quezon Crossing', municipality: 'Quezon', x: 56, y: 78, kmMarker: -18 },
];

export function findLandmark(label = '') {
  const normalized = String(label).trim().toLowerCase();
  if (!normalized) return null;
  return LANDMARKS.find(item => normalized.includes(item.name.toLowerCase())) || null;
}

export function estimateDistanceKm(pickup, dropoff) {
  const p = findLandmark(pickup);
  const d = findLandmark(dropoff);
  if (p && d) {
    return Math.max(3, Math.abs(p.kmMarker - d.kmMarker) || 3);
  }
  const combined = (String(pickup).trim().length + String(dropoff).trim().length) % 14;
  return Math.max(4, 4 + combined);
}

export function detectServiceAreaId(pickup, dropoff, serviceAreas = []) {
  const text = `${pickup} ${dropoff}`.toLowerCase();
  for (const area of serviceAreas) {
    if (text.includes(area.municipality.toLowerCase().replace(' city', ''))) {
      return area.id;
    }
  }
  return serviceAreas[0]?.id || 'AREA-VAL';
}

export function estimateFarePhp(distanceKm, area) {
  const baseFare = Number(area?.baseFarePhp ?? 45);
  const perKm = Number(area?.perKmPhp ?? 14);
  const minFare = Number(area?.minFarePhp ?? 55);
  const extraKm = Math.max(0, Number(distanceKm) - 1);
  // Keep estimates clean in 5-peso increments for demo clarity
  const raw = Math.max(minFare, baseFare + Math.round(extraKm * (perKm * 0.45)));
  return Math.round(raw / 5) * 5;
}

export function computeSettlementAmounts(meterFare, discountInput = 0, discountReason = 'None') {
  const parsedMeter = Math.round(Number(meterFare));
  if (!Number.isFinite(parsedMeter) || parsedMeter <= 0) {
    return { error: 'Meter fare must be greater than ₱0.' };
  }
  let parsedDiscount = Math.round(Number(discountInput || 0));
  if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0 || parsedDiscount > parsedMeter) {
    return { error: 'Authorized discount must be between ₱0 and the meter fare.' };
  }
  if ((discountReason === 'Senior Citizen (20%)' || discountReason === 'PWD (20%)' || discountReason === 'Student (20%)') && parsedDiscount === 0) {
    parsedDiscount = Math.round(parsedMeter * 0.2);
  }
  return {
    meterFare: parsedMeter,
    authorizedDiscount: parsedDiscount,
    discountReason: parsedDiscount > 0 ? (discountReason || 'Authorized discount') : 'None',
    finalFare: parsedMeter - parsedDiscount,
  };
}
