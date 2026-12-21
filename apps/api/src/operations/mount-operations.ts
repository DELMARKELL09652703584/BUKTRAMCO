import express from 'express';
import type { INestApplication } from '@nestjs/common';
import { apiRateLimiter } from './middleware/rateLimit';
import healthRoutes from './routes/health';
import authRoutes from './routes/auth';
import bootstrapRoutes from './routes/bootstrap';
import bookingsRoutes from './routes/bookings';
import fleetRoutes from './routes/fleet';
import driversRoutes from './routes/drivers';
import chargingRoutes from './routes/charging';
import dispatchRoutes from './routes/dispatch';
import paymentsRoutes from './routes/payments';
import remittancesRoutes from './routes/remittances';
import adminRoutes from './routes/admin';
import geoRoutes from './routes/geo';
import supportRoutes from './routes/support';

/**
 * Mounts all BUKTRAMCO domain routers onto the NestJS Express adapter
 * under both `/api/*` (existing React portals) and `/api/v1/*` (versioned clients).
 * Native NestJS controllers (e.g. `/api/v1/telemetry/*`, `/api/v1/nest-health`) remain active alongside them.
 */
export function mountOperationalRouters(app: INestApplication): void {
  const expressApp = app.getHttpAdapter().getInstance();

  const largeJsonParser = express.json({ limit: '4mb' });
  expressApp.use('/api/admin/restore', largeJsonParser);
  expressApp.use('/api/v1/admin/restore', largeJsonParser);

  expressApp.use(
    express.json({
      limit: '256kb',
      verify(req: express.Request & { rawBody?: Buffer }, _res, buf) {
        req.rawBody = buf;
      },
    }),
  );

  expressApp.use('/api', apiRateLimiter);

  // Legacy /api/* prefix keeps 100% compatibility with existing React portals
  expressApp.use('/api/health', healthRoutes);
  expressApp.use('/api/auth', authRoutes);
  expressApp.use('/api/bootstrap', bootstrapRoutes);
  expressApp.use('/api/bookings', bookingsRoutes);
  expressApp.use('/api/fleet', fleetRoutes);
  expressApp.use('/api/drivers', driversRoutes);
  expressApp.use('/api/charging', chargingRoutes);
  expressApp.use('/api/dispatch', dispatchRoutes);
  expressApp.use('/api/payments', paymentsRoutes);
  expressApp.use('/api/remittances', remittancesRoutes);
  expressApp.use('/api/admin', adminRoutes);
  expressApp.use('/api/support', supportRoutes);
  expressApp.use('/api', geoRoutes);

  // Versioned /api/v1/* delegates fleet, charging, remittances, support, governance, telemetry,
  // and dispatch/assign directly to pure NestJS + Drizzle ORM controllers.
  expressApp.use('/api/v1/health', healthRoutes);
  expressApp.use('/api/v1/auth', authRoutes);
  expressApp.use('/api/v1/bootstrap', bootstrapRoutes);
  expressApp.use('/api/v1/bookings', bookingsRoutes);
  expressApp.use('/api/v1/drivers', driversRoutes);
  expressApp.use('/api/v1/payments', paymentsRoutes);
  expressApp.use('/api/v1/admin', adminRoutes);
}
