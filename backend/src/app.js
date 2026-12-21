import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { createRateLimiter } from './middleware/rateLimit.js';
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

  if (env.nodeEnv === 'production') {
    app.set('trust proxy', 1);
    app.use((req, res, next) => req.secure || req.path === '/api/health'
      ? next() : res.status(400).json({ error: 'HTTPS required.' }));
  }
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use(helmet({
    contentSecurityPolicy: false,
    referrerPolicy: { policy: 'no-referrer' },
  }));
  app.use(cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin) || (env.nodeEnv !== 'production' && allowedOrigins.includes('*')) || origin === env.mobileOrigin) return callback(null, true);
      if (['https://buktramco-admin.onrender.com', 'https://buktramco-user-driver.onrender.com', 'https://buktramco-dispatch.onrender.com'].includes(origin)) return callback(null, true);
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }));
  app.use(express.json({ limit: '4mb', verify(req, _res, buffer) {
    if (req.path === '/api/payments/webhooks/gateway') req.rawBody = buffer;
  } }));

  app.get('/', (_req, res) => {
    res.json({
      service: 'BUKTRAMCO EV Taxi Central Backend (Node.js REST & WebSocket API)',
      environment: env.nodeEnv,
      healthUrl: '/api/health',
      message: 'Central Node.js REST & WebSocket API backing Admin, Mobile (User + Driver), Super Admin, and Dispatch portals.',
    });
  });

  const authLimiter = createRateLimiter({ windowMs: 60_000, max: 40, name: 'auth' });
  const paymentLimiter = createRateLimiter({ windowMs: 60_000, max: 90, name: 'payment' });
  const bookingLimiter = createRateLimiter({ windowMs: 60_000, max: 120, name: 'booking' });

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/bootstrap', bootstrapRoutes);
  app.use('/api/bookings', bookingLimiter, bookingsRoutes);
  app.use('/api/fleet', fleetRoutes);
  app.use('/api/drivers', driversRoutes);
  app.use('/api/charging', chargingRoutes);
  app.use('/api/dispatch', dispatchRoutes);
  app.use('/api/payments', paymentLimiter, paymentsRoutes);
  app.use('/api/remittances', paymentLimiter, remittancesRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/support', supportRoutes);
  app.use('/api', geoRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    console.error('[BUKTRAMCO API Error]', status, err.name);
    const safeMessage = status >= 500 && env.nodeEnv === 'production'
      ? 'Internal server error.'
      : (err.message || 'Internal server error.');
    res.status(status).json({ error: safeMessage });
  });

  return app;
}
