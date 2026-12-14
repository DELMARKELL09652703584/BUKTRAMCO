# BUKTRAMCO Backend (Node.js + Express REST API + Supabase)

## Structure
- `src/config/`: `env.js`, `supabase.js`, `permissions.js`
- `src/middleware/`: `auth.js` (JWT verification & RBAC `requirePermission`)
- `src/routes/`: REST endpoints for auth, bootstrap, bookings, fleet, drivers, charging, dispatch, payments, remittances, admin, health
- `src/services/`: `rangeGuard.js`, `fareService.js`, `pilotMetrics.js`, `store.js`
- `supabase/`: `001_schema.sql`, `002_rls_policies.sql`, `003_seed.sql`
- `tests/`: `api.test.js`

## Scripts
- `npm run dev` — Start Express API on port 4000 with file watch
- `npm test` — Run end-to-end REST API integration tests (`node --test`)
- `npm run seed:supabase` — Verify Supabase schema connectivity
