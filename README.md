# BUKTRAMCO EV Taxi — Mobility OS

Full-stack integrated ride-hailing, real-time fleet management, EV Range Guard dispatch, and hybrid payment system aligned with `BUKTRAMCO_EV_Taxi_Board_Presentation_Guide.pptx` (Slides 1–14).

## Architecture & Tech Stack

- **Frontend:** HTML, CSS, JavaScript, **React**, **Tailwind CSS**, **shadcn/ui** (`frontend/src/`)
- **Backend:** **Node.js**, **Express REST API**, JWT RBAC (`backend/src/`)
- **Database:** **Supabase (PostgreSQL)** (`backend/supabase/` migrations + `@supabase/supabase-js`) with local JSON persistence for development (`backend/data/db.json`) when Supabase `.env` variables are not yet configured.

## Project Layout

```text
frontend/src/
  app/                 App shell, permissions RBAC map, API-backed context
  components/          Shared TopBar, PortalShell, MobileShell, corridor maps & shadcn/ui primitives
  user/                User/Client Mobile App (components, pages, layouts, styles, UserApp.jsx)
  driver/              Driver Mobile App (components, pages, layouts, styles, DriverApp.jsx)
  dispatcher/          Dispatch Web System (components, pages, layouts, styles, DispatcherApp.jsx)
  admin/               Admin Portal (components, pages, layouts, styles, AdminApp.jsx)
frontend/tests/        Chromium workflow and accessibility tests
backend/
  src/config/          Environment & Supabase admin client, RBAC permissions
  src/middleware/      JWT authentication & permission enforcement
  src/routes/          REST API routers (/api/auth, /api/bookings, /api/fleet, /api/charging, /api/payments, /api/remittances, /api/dispatch, /api/admin)
  src/services/        EV Range Guard, fare estimation, pilot KPI metrics, Supabase/local store
  supabase/            Ordered migrations and optional development fixtures
  tests/               End-to-end Node.js REST API integration tests
```

## Local development

Use Node.js 22.12+ or a recent Node.js 24 release. Install dependencies in both packages, then start the API and three web builds.

```sh
npm ci
npm --prefix backend ci
npm run dev
```

| Interface | Address |
| --- | --- |
| Passenger | http://localhost:5174/passenger |
| Driver | http://localhost:5174/driver |
| Admin | http://localhost:5173/admin |
| Super Admin | http://localhost:5173/super-admin |
| Dispatch | http://localhost:5176/dispatch |
| API and WebSocket | http://localhost:4000/api/health and ws://localhost:4000/ws |

Regular development uses the Supabase connection when configured. For disposable local work, keep Supabase and merchant credentials out of both environment files and the shell. The development API otherwise persists data in `backend/data/db.json`. The test suites isolate their records automatically.

## Verification

```sh
npm run lint
npm run test:backend
npx playwright-core install chromium
npm run test:mobile
npm run build
npm run build:dispatch
```

Use `CHROMIUM_PATH` to select an existing Chromium executable. The mobile suite builds `dist-mobile`, starts a local API and exercises the passenger and driver apps together. It blocks external browser requests and service workers. Hosted checkout and signed notifications use test fixtures. Backend tests cover HTTP permissions, payment state changes and an in-memory PostgreSQL transaction with simulated Supabase roles. The database test omits PostGIS, external authentication and PostgREST.

## Database preparation

Review the target schema and back up existing data first. Apply missing migrations from `backend/supabase/` in staging before updating the API.

1. For a new database use `001_schema.sql`, `002_rls_policies.sql`, the schema portion of `002_rbac_10_roles.sql`, `003_complete_operations.sql`, then `004_postgis_spatial.sql` with PostGIS available. Keep the account inserts in section 3 of the RBAC script and `003_seed.sql` for disposable demo databases only. Provision the cooperative, active accounts, drivers, vehicles and service areas through trusted administration.
2. Apply `005_driver_selection_scheduling.sql`, `006_card_payments.sql` and `007_gcash_payments.sql` in order. Reapplying 006 alone would exclude GCash.
3. Review duplicate booking payments, receipt numbers and remittance references with finance. Apply `008_checkout.sql`, `009_proposal_compliance.sql`, `010_trip_payments.sql` and `011_api_privacy.sql`. Migration 010 commits the trip and ledger as a single database transaction. Migration 011 restricts private tables to the server API. Verify any other integrations that read those tables directly.
4. Test the REST API and the `commit_ride_payment` RPC on staging. Verify that a passenger cannot retrieve a different passenger's receipt or alerts. A database failure during completion must leave the trip in progress and the ledger unchanged.

## Payment and release checklist

- Set `NODE_ENV=production`, HTTPS `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and distinct random `JWT_SECRET` and `PAYMENT_ENCRYPTION_KEY` values of at least 32 characters. Keep these in server secrets. Plan migration of signed records and encrypted checkout links before rotating keys. Disable demo accounts.
- Terminate HTTPS and WSS at a trusted proxy which sets the forwarding headers and prevents direct access to the API port. Configure `CORS_ORIGIN` with exact comma-separated HTTPS origins, `MOBILE_ORIGIN` with the HTTPS passenger origin, and `VITE_API_URL` if the API uses a separate host. Serve direct loads of `/passenger` and `/driver` from the mobile build. Configure and test the intended OTP delivery provider.
- Cash needs the assigned driver's explicit collection confirmation. Manual digital payments require an external terminal or merchant receipt and finance verification. A saved reminder contains a provider or network and four digits. Enter card and wallet credentials only on the hosted provider page.
- For approved [PayMongo hosted checkout](https://docs.paymongo.com/docs/payment-channels-hosted-checkout), configure `PAYMONGO_SECRET_KEY`, `PAYMONGO_WEBHOOK_SECRET` and the [signed webhook](https://docs.paymongo.com/docs/developer-tools-webhook-setup-management) at HTTPS `POST /api/payments/webhooks/gateway` for `checkout_session.payment.paid`. Enable `phase2Provider=paymongo` and `phase2Approved` in governance. Start with test keys. Verify debit, credit and GCash success, cancellation, retry, delayed confirmation and duplicate events. Returning to the app leaves the fare pending until the signed payment matches. The refund endpoint records a finance adjustment. A merchant refund still needs separate processing.
- Before live transactions, complete merchant activation, PCI scope review, device and PWA installation tests, live map and GPS checks, load testing and a security review. Confirm cash reconciliation, account recovery, and offline synchronization on actual devices. Sync pending actions before changing versions or signing out.
