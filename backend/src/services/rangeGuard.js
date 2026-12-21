/**
 * EV Range Guard Service (Slide 7)
 * Decision support only; does not replace the vehicle onboard BMS or safety systems.
 * Formula: requiredRangeKm = pickupEstimateKm + tripDistanceKm + chargingAccessKm + safetyReserveKm
 */

export function computeRequiredRangeKm(tripDistanceKm, policy) {
  const trip = Math.max(1, Math.round(Number(tripDistanceKm) || 0));
  const pickup = Math.max(0, Math.round(Number(policy?.pickupEstimateKm ?? 2)));
  const chargingAccess = Math.max(0, Math.round(Number(policy?.chargingAccessKm ?? 10)));
  const reserve = Math.max(0, Math.round(Number(policy?.reserveKm ?? policy?.safetyReserveKm ?? 10)));
  return trip + pickup + chargingAccess + reserve;
}

export function evaluateVehicleEligibility(vehicle, tripDistanceKm, policy) {
  const requiredRangeKm = computeRequiredRangeKm(tripDistanceKm, policy);
  const lowThreshold = Number(policy?.lowBatteryThresholdPct ?? 25);

  if (!vehicle) {
    return { eligible: false, requiredRangeKm, marginKm: -requiredRangeKm, reason: 'Vehicle not found' };
  }
  if (vehicle.status !== 'available') {
    return {
      eligible: false,
      requiredRangeKm,
      marginKm: vehicle.rangeKm - requiredRangeKm,
      reason: `Not available (${vehicle.status})`,
    };
  }
  if (vehicle.battery <= lowThreshold && vehicle.rangeKm < requiredRangeKm) {
    return {
      eligible: false,
      requiredRangeKm,
      marginKm: vehicle.rangeKm - requiredRangeKm,
      reason: `Range ${vehicle.rangeKm}km < ${requiredRangeKm}km needed & battery ${vehicle.battery}%`,
    };
  }
  if (vehicle.rangeKm < requiredRangeKm) {
    return {
      eligible: false,
      requiredRangeKm,
      marginKm: vehicle.rangeKm - requiredRangeKm,
      reason: `Range ${vehicle.rangeKm}km < ${requiredRangeKm}km needed`,
    };
  }

  return {
    eligible: true,
    requiredRangeKm,
    marginKm: vehicle.rangeKm - requiredRangeKm,
    reason: `Eligible (+${vehicle.rangeKm - requiredRangeKm} km margin)`,
  };
}
