import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required.'),
  password: z.string().min(1, 'Password is required.'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required.'),
});

export const logoutSchema = z.object({
  refreshToken: z.string().optional(),
});

export const createBookingSchema = z.object({
  pickup: z.string().trim().min(2, 'Pickup location is required.').max(200),
  dropoff: z.string().trim().min(2, 'Dropoff location is required.').max(200),
  pickupLat: z.coerce.number().min(-90).max(90).optional(),
  pickupLng: z.coerce.number().min(-180).max(180).optional(),
  dropoffLat: z.coerce.number().min(-90).max(90).optional(),
  dropoffLng: z.coerce.number().min(-180).max(180).optional(),
  distanceKm: z.coerce.number().positive().max(300).optional(),
  paymentMethod: z.enum(['Cash', 'QR Ph', 'PayMongo', 'Maya']).default('Cash'),
  selectedDriverId: z.string().trim().max(40).optional(),
  scheduledAt: z.string().datetime().optional(),
});

export const assignDispatchSchema = z.object({
  bookingId: z.string().trim().min(1, 'Booking ID is required.'),
  vehicleId: z.string().trim().min(1, 'Vehicle ID is required.'),
  driverId: z.string().trim().min(1, 'Driver ID is required.'),
  tripDistanceKm: z.coerce.number().positive().max(300).default(12),
});

export const telemetryPingSchema = z.object({
  vehicleId: z.string().trim().min(1, 'Vehicle ID is required.'),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  speedKph: z.coerce.number().min(0).max(200).default(0),
  batteryPct: z.coerce.number().min(0).max(100).optional(),
  rangeKm: z.coerce.number().min(0).max(1000).optional(),
});

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().positive().max(100).default(15),
});

export const createVehicleSchema = z.object({
  plateNo: z.string().trim().min(3, 'Plate number is required.').max(24),
  model: z.string().trim().min(2, 'Vehicle model is required.').max(80),
  batteryPct: z.coerce.number().int().min(0).max(100).default(100),
  rangeKm: z.coerce.number().int().min(0).max(1000).default(300),
  assignedDriverId: z.string().trim().max(40).optional(),
});

export const updateVehicleStatusSchema = z.object({
  status: z.enum(['available', 'on-trip', 'charging', 'low-battery', 'maintenance', 'offline']),
  batteryPct: z.coerce.number().int().min(0).max(100).optional(),
  rangeKm: z.coerce.number().int().min(0).max(1000).optional(),
});

export const startChargingSessionSchema = z.object({
  vehicleId: z.string().trim().min(1, 'Vehicle ID is required.'),
  stationId: z.string().trim().min(1, 'Charging station ID is required.'),
  startBatteryPct: z.coerce.number().int().min(0).max(100),
  notes: z.string().trim().max(300).optional(),
});

export const createRemittanceSchema = z.object({
  driverId: z.string().trim().min(1, 'Driver ID is required.'),
  driverName: z.string().trim().min(1, 'Driver name is required.').max(120),
  expectedCashPhp: z.coerce.number().int().min(0),
  submittedCashPhp: z.coerce.number().int().min(0),
  notes: z.string().trim().max(300).optional(),
});

export const createSupportTicketSchema = z.object({
  category: z.string().trim().min(1).max(60).default('General'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  subject: z.string().trim().min(3, 'Ticket subject is required.').max(160),
  description: z.string().trim().min(5, 'Ticket description is required.').max(1500),
  bookingId: z.string().trim().max(40).optional(),
});

export const sosAlertSchema = z.object({
  bookingId: z.string().trim().max(40).optional(),
  location: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(500).default('Emergency SOS triggered'),
});

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export type LoginDto = z.infer<typeof loginSchema>;
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;
export type CreateBookingDto = z.infer<typeof createBookingSchema>;
export type AssignDispatchDto = z.infer<typeof assignDispatchSchema>;
export type TelemetryPingDto = z.infer<typeof telemetryPingSchema>;
export type NearbyQueryDto = z.infer<typeof nearbyQuerySchema>;
export type CreateVehicleDto = z.infer<typeof createVehicleSchema>;
export type UpdateVehicleStatusDto = z.infer<typeof updateVehicleStatusSchema>;
export type StartChargingSessionDto = z.infer<typeof startChargingSessionSchema>;
export type CreateRemittanceDto = z.infer<typeof createRemittanceSchema>;
export type CreateSupportTicketDto = z.infer<typeof createSupportTicketSchema>;
export type SosAlertDto = z.infer<typeof sosAlertSchema>;
export type PaginationQueryDto = z.infer<typeof paginationQuerySchema>;
