import { BUKIDNON_LANDMARKS } from './geoService.js';

export function findLandmark(label = '') {
  const normalized = String(label).trim().toLowerCase();
  if (!normalized) return null;
  return BUKIDNON_LANDMARKS.find(item => normalized.includes(item.name.toLowerCase())) || null;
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
