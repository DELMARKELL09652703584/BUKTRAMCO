import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { apiClient } from './api';

export const DRIVER_BG_LOCATION_TASK = 'BUKTRAMCO_DRIVER_BG_GPS';

let activeVehicleId = 'EV-01';
let activeBatteryPct = 85;

export function setTrackedVehicleContext(vehicleId: string, batteryPct: number): void {
  activeVehicleId = vehicleId;
  activeBatteryPct = batteryPct;
}

if (!TaskManager.isTaskDefined(DRIVER_BG_LOCATION_TASK)) {
  TaskManager.defineTask(DRIVER_BG_LOCATION_TASK, async ({ data, error }) => {
    if (error || !data) return;
    const { locations } = data as { locations?: Location.LocationObject[] };
    const latest = locations?.[locations.length - 1];
    if (!latest) return;

    const speedMps = latest.coords.speed ?? 0;
    const speedKph = Math.max(0, Math.round(speedMps * 3.6));

    try {
      await apiClient.sendTelemetryPing({
        vehicleId: activeVehicleId,
        lat: latest.coords.latitude,
        lng: latest.coords.longitude,
        speedKph,
        batteryPct: activeBatteryPct,
      });
    } catch {
      // Network hiccup in background; next interval will retry
    }
  });
}

export async function startDriverBackgroundTracking(
  vehicleId: string,
  batteryPct: number,
): Promise<{ started: boolean; reason?: string }> {
  setTrackedVehicleContext(vehicleId, batteryPct);

  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    return { started: false, reason: 'Foreground location permission denied.' };
  }

  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.status !== 'granted') {
    return { started: false, reason: 'Background location permission is required while on shift.' };
  }

  const alreadyStarted = await Location.hasStartedLocationUpdatesAsync(DRIVER_BG_LOCATION_TASK);
  if (!alreadyStarted) {
    await Location.startLocationUpdatesAsync(DRIVER_BG_LOCATION_TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 5000,
      distanceInterval: 15,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'BUKTRAMCO EV Driver Online',
        notificationBody: `Streaming live GPS for ${vehicleId} to Dispatch`,
        notificationColor: '#0F766E',
      },
    });
  }

  return { started: true };
}

export async function stopDriverBackgroundTracking(): Promise<void> {
  const started = await Location.hasStartedLocationUpdatesAsync(DRIVER_BG_LOCATION_TASK).catch(() => false);
  if (started) {
    await Location.stopLocationUpdatesAsync(DRIVER_BG_LOCATION_TASK);
  }
}
