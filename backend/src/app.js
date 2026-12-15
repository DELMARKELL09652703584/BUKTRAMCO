import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import bootstrapRoutes from './routes/bootstrap.js';
import bookingsRoutes from './routes/bookings.js';
import fleetRoutes from './routes/fleet.js';
import driversRoutes from './routes/drivers.js';
import chargingRoutes from './routes/charging.js';
import dispatchRoutes from './routes/dispatch.js';
import paymentsRoutes from './routes/payments.js';
import remittancesRoutes from './routes/remittances.js';
import adminRoutes from './routes/admin.js';
import geoRoutes from './routes/geo.js';
import supportRoutes from './routes/support.js';

export function createApp() {
  const app = express();

  const allowedOrigins = env.corsOrigin.split(',').map(s => s.trim()).filter(Boolean);

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return callback(null, true);
      if (/^https:\/\/buktramco[a-z0-9-]*\.onrender\.com$/i.test(origin)) return callback(null, true);
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }));
  app.use(express.json({ limit: '4mb' }));

  app.get('/', (_req, res) => {
    res.json({
      service: 'BUKTRAMCO EV Taxi Central Backend (Node.js REST & WebSocket API)',
      environment: env.nodeEnv,
      healthUrl: '/api/health',
      message: 'Central Node.js REST & WebSocket API backing Admin, Mobile (User + Driver), Super Admin, and Dispatch portals.',
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/bootstrap', bootstrapRoutes);
  app.use('/api/bookings', bookingsRoutes);
  app.use('/api/fleet', fleetRoutes);
  app.use('/api/drivers', driversRoutes);
  app.use('/api/charging', chargingRoutes);
  app.use('/api/dispatch', dispatchRoutes);
  app.use('/api/payments', paymentsRoutes);
  app.use('/api/remittances', remittancesRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/support', supportRoutes);
  app.use('/api', geoRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err, _req, res, _next) => {
    console.error('[BUKTRAMCO API Error]', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error.',
    });
  });

  return app;
}
