import type { RangeGuardPolicy, RangeGuardResult } from '@buktramco/types';

export const DEFAULT_RANGE_GUARD_POLICY: RangeGuardPolicy = {
  minDispatchBatteryPct: 25,
  safetyReserveKm: 25,
  lowBatteryThresholdPct: 20,
};

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

export function estimateFarePhp(distanceKm: number, baseFare = 50, perKmRate = 15): number {
  const safeDistance = Math.max(1, Number.isFinite(distanceKm) ? distanceKm : 1);
  return Math.round(baseFare + safeDistance * perKmRate);
}

/**
 * Core EV Range Guard rule shared across Web Dispatch, Mobile Driver/Passenger, and NestJS API.
 */
export function evaluateRangeGuard(
  params: {
    batteryPct: number;
    availableRangeKm: number;
    tripDistanceKm: number;
    distanceToChargerKm?: number;
  },
  policy: RangeGuardPolicy = DEFAULT_RANGE_GUARD_POLICY,
): RangeGuardResult {
  const toCharger = params.distanceToChargerKm ?? 8;
  const requiredRangeKm = Math.round(params.tripDistanceKm + toCharger + policy.safetyReserveKm);

  if (params.batteryPct < policy.minDispatchBatteryPct) {
    return {
      allowed: false,
      requiredRangeKm,
      availableRangeKm: params.availableRangeKm,
      batteryPct: params.batteryPct,
      reason: `Battery ${params.batteryPct}% is below minimum dispatch threshold (${policy.minDispatchBatteryPct}%).`,
    };
  }

  if (params.availableRangeKm < requiredRangeKm) {
    return {
      allowed: false,
      requiredRangeKm,
      availableRangeKm: params.availableRangeKm,
      batteryPct: params.batteryPct,
      reason: `Available range (${params.availableRangeKm} km) is less than required (${requiredRangeKm} km including safety reserve).`,
    };
  }

  return {
    allowed: true,
    requiredRangeKm,
    availableRangeKm: params.availableRangeKm,
    batteryPct: params.batteryPct,
    reason: 'EV Range Guard passed.',
  };
}
