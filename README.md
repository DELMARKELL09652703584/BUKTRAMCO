# BUKTRAMCO EV Taxi — Mobility OS

Full-stack integrated ride-hailing, real-time fleet management, EV Range Guard dispatch, and hybrid payment system aligned with `BUKTRAMCO_EV_Taxi_Board_Presentation_Guide.pptx` (Slides 1–14).

## Architecture & Tech Stack

- **Frontend:** HTML, CSS, JavaScript, **React**, **Tailwind CSS**, **shadcn/ui** (`frontend/src/`)
- **Backend:** **Node.js**, **Express REST API**, JWT RBAC (`backend/src/`)
- **Database:** **Supabase (PostgreSQL)** (`backend/supabase/` migrations + `@supabase/supabase-js`) with automatic local JSON persistence fallback (`backend/data/db.json`) when Supabase `.env` variables are not yet configured.

## Project Layout

```text
frontend/src/
  app/                 App shell, permissions RBAC map, API-backed context
  components/layout/   TopBar with portal switch, auth dialog, offline sync, demo guide
  components/ui/       shadcn/ui primitives (Button, Card, Dialog, Tabs, Table, Select, Switch, etc.)
  features/
    super-admin/       Technical Admin, multi-tenant orgs, RBAC matrix, audit trail
    admin/             Cooperative Admin portal (Overview, Fleet, Drivers, Charging, Service Areas, Finance, Governance)
    dispatch/          Dispatch command center, hotline/street-hail entry, EV Range Guard
    passenger/         Passenger app (GPS, map pins, landmarks, tracking, Cash/QR Ph, feedback)
    driver/            Driver in-cab app (shift login, offers, navigation, meter settle, street hail, charging, remittance)
backend/
  src/config/          Environment & Supabase admin client, RBAC permissions
  src/middleware/      JWT authentication & permission enforcement
  src/routes/          REST API routers (/api/auth, /api/bookings, /api/fleet, /api/charging, /api/payments, /api/remittances, /api/dispatch, /api/admin)
  src/services/        EV Range Guard, fare estimation, pilot KPI metrics, Supabase/local store
  supabase/            SQL schema (001_schema.sql), RLS policies (002_rls_policies.sql), seed data (003_seed.sql)
  tests/               End-to-end Node.js REST API integration tests
```

## Quick Start

1. Install dependencies (if not already installed):
   ```bash
   npm install
   npm --prefix backend install
   ```
2. Run the shared Node.js backend (`http://localhost:4000`), Admin Website (`http://localhost:5173`), Passenger + Driver Mobile Apps (`http://localhost:5174`), Super Admin Portal (`http://localhost:5175`), and Dispatch System (`http://localhost:5176`) together:
   ```bash
   npm run dev
   ```
   - **Admin Website:** `http://localhost:5173` (`/admin`)
   - **Passenger & Driver Mobile Apps:** `http://localhost:5174` (`/passenger`, `/driver`)
   - **Super Admin Portal:** `http://localhost:5175` (`/super-admin`)
   - **Dispatch Web System:** `http://localhost:5176` (`/dispatch`)
   - **Central Backend & WebSockets:** `http://localhost:4000` (`/api/*`, `/ws`)
3. Run tests, lint, and builds:
   ```bash
   npm run test:backend
   npm run lint
   npm run build
   npm run build:mobile
   npm run build:super-admin
   npm run build:dispatch
   ```

## Connecting Live Supabase PostgreSQL

1. Create a Supabase project and run the SQL scripts in order inside the **Supabase SQL Editor**:
   - `backend/supabase/001_schema.sql`
   - `backend/supabase/002_rls_policies.sql`
   - `backend/supabase/003_seed.sql`
   - `backend/supabase/004_postgis_spatial.sql` (PostGIS extension, spatial columns, nearest-EV query, GPS telemetry & discount policies)
2. Copy `backend/.env.example` to `backend/.env` and fill in:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Restart `npm run dev`. The API health badge in the top bar will switch to **SUPABASE LIVE**.
