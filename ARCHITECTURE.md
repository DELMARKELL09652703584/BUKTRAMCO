# BUKTRAMCO EV Taxi — Mobility OS: System Architecture & Framework Blueprint

This document defines the recommended production **system architecture**, **technology stack**, **scalability strategy**, **security baseline (including RA 10173 compliance)**, and **phased migration roadmap** for the BUKTRAMCO EV Taxi Mobility OS.

---

## 1. Architectural Pattern: Stateless Modular Monolith + Real-Time Event Layer

For a regional EV taxi cooperative platform serving multiple client surfaces (Passenger, Driver, Dispatch, Admin, Finance, Super Admin), the optimal architecture is a **Stateless Modular Monolith** backed by **PostgreSQL + PostGIS** and **Redis**.

- **Why Modular Monolith (not Microservices):** Keeps transactional workflows (Booking + EV Range Guard + Driver Assignment + Payment) fast and ACID-compliant in a single deployable backend, without distributed-system latency or operational overhead.
- **Why Stateless:** Zero session, OTP, or WebSocket state lives in Node.js process memory. Multiple identical API replicas run behind a load balancer for horizontal scaling and zero-downtime deployments.
- **One Shared Backend for Web & Mobile:** A single backend codebase serves both the Web portals and Mobile apps so business logic, RBAC, fare calculations, and real-time events have one source of truth.

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        WEB_DISP["Dispatch Web Portal\n(React + TS + Vite)"]
        WEB_ADM["Admin / Finance / Super Admin\n(React + TS + Vite)"]
        MOB_PASS["Passenger Mobile App\n(React Native + Expo)"]
        MOB_DRV["Driver Mobile App\n(React Native + Expo\nBackground GPS + Push)"]
    end

    EDGE["Edge Layer\nCloudflare WAF / DDoS / CDN / TLS"]

    WEB_DISP --> EDGE
    WEB_ADM --> EDGE
    MOB_PASS --> EDGE
    MOB_DRV --> EDGE

    LB["Load Balancer (HTTPS / WSS)"]
    EDGE --> LB

    subgraph Compute["Stateless Backend Cluster (2+ Replicas)"]
        API["NestJS REST API\nAuth, 10-Role RBAC Guards,\nBookings, EV Range Guard,\nFleet, Charging, Payments, Remittances"]
        WS["NestJS WebSocket Gateway\nAuthenticated Room Subscriptions\n(org / dispatch / trip / driver)"]
        WORKERS["BullMQ Background Workers\nSMS/Email OTP, Push Alerts,\nGPS Batch Flush, Receipts"]
    end

    LB --> API
    LB --> WS

    subgraph Data["Data & Real-Time Infrastructure"]
        PG[("PostgreSQL + PostGIS\n(System of Record,\nACID Transactions, RLS,\nAppend-Only Audit Logs)")]
        REDIS[("Redis\n(Live EV GEO, WS Pub/Sub,\nOTPs, Rate Limits, Queues)")]
    end

    API --> PG
    API --> REDIS
    WS --> REDIS
    WORKERS --> REDIS
    WORKERS --> PG

    subgraph External["External Integrations"]
        PAY["PayMongo / Maya\n(Signed Webhooks)"]
        MSG["Semaphore SMS / Resend Email\nFCM / APNs Push"]
    end

    PAY --> EDGE
    WORKERS --> MSG
```

---

## 2. Recommended Framework & Tech Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Web Frontends** (Dispatch, Admin, Super Admin) | **React + TypeScript + Vite + Tailwind CSS + shadcn/ui** | Builds directly on the existing web UI; ideal for dense, real-time maps, tables, and operational dashboards. |
| **Mobile Apps** (Passenger & Driver) | **React Native + Expo (TypeScript)** | True native iOS & Android apps required for reliable **locked-screen background GPS tracking**, **native push notifications (FCM/APNs)**, and app store distribution. *(Fastest interim alternative: **Capacitor** wrapping the existing React mobile build.)* |
| **Backend Framework** | **NestJS (TypeScript)** on Node.js | Built for modular monoliths: enforces strict domain modules, native **RBAC Guards** (for 10 roles), **Zod** validation pipes, **WebSocket Gateways** with Redis adapter, **BullMQ** queues, and OpenAPI/Swagger generation. |
| **Monorepo Tooling** | **npm workspaces** | Single TypeScript repository sharing types, Zod schemas, fare/Range Guard formulas, and typed API clients across Web, Mobile, and Backend using npm only. |
| **Primary Database** | **PostgreSQL + PostGIS** (Supabase / Managed PG) + **Drizzle ORM** | ACID transactions, row-level locking (`FOR UPDATE SKIP LOCKED`), native geospatial indexing, Row-Level Security (RLS), and versioned SQL migrations. |
| **Real-Time & Geo Cache** | **Redis** (`ioredis`) | Sub-10ms live EV tracking (`GEOADD`/`GEOSEARCH`), WebSocket Pub/Sub backplane across replicas, OTP TTL storage, and distributed rate limiting. |
| **Async Job Queue** | **BullMQ** (Redis-backed) | Decouples slow or retryable work: SMS/Email OTP delivery, push notifications, payment receipt generation, and periodic GPS batch inserts. |
| **Edge & Hosting** | **Cloudflare (WAF/CDN)** + **Always-on Containers** (2+ replicas) + **PgBouncer / Supavisor** | Eliminates cold starts and WebSocket drops; protects APIs from DDoS and abuse; pools database connections cleanly. |

---

## 3. Target Monorepo & Backend Module Layout

```text
buktramco/
├── apps/
│   ├── api/                        # NestJS Modular Monolith (REST + WebSockets + Workers)
│   │   └── src/
│   │       ├── common/             # Auth guards, RBAC decorators, Zod pipes, Pino logger, filters
│   │       ├── modules/
│   │       │   ├── auth/           # Login, refresh rotation, OTP, RBAC, session revocation
│   │       │   ├── bookings/       # Trip lifecycle, scheduling, fare estimation, feedback
│   │       │   ├── dispatch/       # Auto-dispatch, EV Range Guard, transactional driver locking
│   │       │   ├── fleet/          # Vehicles, drivers, compliance, downtime records
│   │       │   ├── telemetry/      # Live GPS ingestion -> Redis GEO + batched PostGIS history
│   │       │   ├── charging/       # Charging stations, sessions, energy & utility expenses
│   │       │   ├── payments/       # Cash/QR Ph reconciliation, refunds, PayMongo/Maya webhooks
│   │       │   ├── remittances/    # Driver daily remittance workflow & finance verification
│   │       │   ├── support/        # Emergency & customer support ticket escalation
│   │       │   └── governance/     # Multi-org settings, licensing, immutable audit logs
│   │       └── realtime/           # Authenticated WS Gateway + Redis Pub/Sub adapter
│   ├── web-admin/                  # React + TS + Vite (Admin, Finance, Super Admin)
│   ├── web-dispatch/               # React + TS + Vite (Dispatch Operations Center)
│   └── mobile/                     # React Native + Expo (Passenger & Driver modes/apps)
├── packages/
│   ├── schemas/                    # Shared Zod request/response validation schemas
│   ├── types/                      # Shared TypeScript domain interfaces & RBAC permission map
│   ├── domain/                     # Shared pure business rules (fare calc, EV Range Guard)
│   └── api-client/                 # Typed REST + WebSocket client SDK
└── infra/
    ├── migrations/                 # Versioned PostgreSQL + PostGIS SQL migrations
    └── docker/                     # Production Dockerfiles & deployment manifests
```

### API Surface Boundaries (One Shared Backend)
All clients talk to the same versioned API, segmented cleanly by role and surface:
- `/api/v1/auth/*` — Authentication, refresh tokens, OTP verification
- `/api/v1/passenger/*` — Passenger booking, saved places, trip tracking, ratings
- `/api/v1/driver/*` — Shift status, ride accept/decline, trip transitions, GPS telemetry pings
- `/api/v1/dispatch/*` — Live fleet map, manual/auto assignment, Range Guard overrides
- `/api/v1/admin/*` — Fleet, charging, finance reconciliation, remittances, support, governance
- `/api/v1/webhooks/*` — Signed PayMongo / Maya payment callbacks

---

## 4. Scalability Strategy

### 4.1 Targeted SQL & Transactional Locking (Eliminate Whole-State Reads)
- Replace whole-database `SELECT *` reads and bulk upserts (`backend/src/services/store.js`) with **per-domain repositories** using targeted queries, pagination, and composite indexes (e.g., `(organization_id, status, requested_at DESC)`).
- Wrap critical state transitions—especially **booking-to-driver assignment**—in PostgreSQL transactions using `SELECT ... FOR UPDATE SKIP LOCKED` to guarantee two dispatchers or concurrent auto-dispatch jobs can never double-book the same EV.
- Route all backend database traffic through a connection pooler (**Supavisor / PgBouncer** in transaction mode).

### 4.2 High-Frequency GPS Telemetry Pipeline
Writing every 3–5 second driver GPS ping directly to PostgreSQL creates heavy write amplification. Instead:
1. Driver app sends batched GPS + battery SoC pings to `/api/v1/driver/telemetry` (or authenticated WS).
2. Backend updates **Redis GEO** (`GEOADD fleet:{orgId}:live lng lat vehicleId`) and a Redis Hash (`vehicle:{id}:state` for battery %, speed, status).
3. Dispatch & Range Guard run sub-10ms proximity queries via `GEOSEARCH`.
4. Live position updates fan out to subscribed dispatch/trip WebSocket rooms via **Redis Pub/Sub**.
5. A **BullMQ worker** flushes historical breadcrumbs in batches every 30–60 seconds into a **time-partitioned** `gps_telemetry_logs` table (monthly partitions).

### 4.3 Horizontal WebSocket Scaling
- Attach a **Redis Pub/Sub adapter** to the WebSocket gateway so an event emitted on API Replica A is delivered to clients connected to API Replica B.
- Scope subscriptions to rooms (`org:{orgId}:dispatch`, `driver:{driverId}`, `trip:{bookingId}`)—never globally broadcast events to all connected sockets.

### 4.4 Shared Cache & Ephemeral State
- Store OTP codes, password reset tokens, and rate-limit counters in **Redis** with strict TTLs—never in Node.js `Map` objects.
- Replace raw TCP socket calls (`backend/src/services/cacheService.js`) with **`ioredis`** configured with TLS, authentication, and connection pooling.

---

## 5. Security Architecture & RA 10173 Compliance

### 5.1 Authentication & Session Hardening
- **Short-Lived Access Tokens:** Issue 15-minute JWT access tokens paired with rotating, hashed **refresh tokens** stored in PostgreSQL/Redis (`HttpOnly; Secure; SameSite=Strict` cookies on web; OS Keychain/Keystore via `expo-secure-store` on mobile) so stolen driver/admin sessions can be revoked immediately.
- **Secret Hygiene:** Fail fast on startup in production if `JWT_SECRET` or webhook secrets are missing or weak (no hardcoded fallback defaults).
- **Disable Demo Endpoints in Production:** Gate `/api/auth/demo-accounts` strictly behind `ALLOW_DEMO_SWITCH=true` and return `404` in production to prevent account/email enumeration.
- **Rate Limiting:** Apply Redis-backed rate limits (`express-rate-limit` / `@nestjs/throttler`) on `/login`, `/register`, `/request-otp`, password resets, and booking creation.

### 5.2 Authorization & Defense-in-Depth Multi-Tenancy
- **API Layer:** Enforce 10-role RBAC permissions via NestJS Guards on every endpoint.
- **Database Layer (RLS):** Enable PostgreSQL **Row-Level Security (RLS)** on *every* table (including support tickets, refunds, charging expenses, schedules, and compliance tables). Pass tenant/role context per transaction (`SET LOCAL app.org_id = ...; SET LOCAL app.role = ...;`) or use user-scoped JWTs so PostgreSQL enforces cooperative isolation even if application code has a bug.

### 5.3 WebSocket Security
- Require authentication before completing the WebSocket handshake (via short-lived one-time WS ticket fetched over authenticated REST, not long-lived JWTs in URL query strings that leak into access logs).
- Reject unauthenticated connections immediately; authorize every room subscription against `user.organizationId`, `user.role`, and `user.id`.

### 5.4 Payment & Webhook Integrity
- **Raw Body HMAC Verification:** Capture the exact raw request buffer (`req.rawBody`) before JSON parsing and verify PayMongo/Maya HMAC-SHA256 signatures with `crypto.timingSafeEqual`.
- **Replay & Duplicate Protection:** Enforce a ±5 minute timestamp tolerance on webhook headers and add a `UNIQUE` database constraint on `gateway_event_id` for strict idempotency.

### 5.5 Input Validation, Headers & RA 10173 Data Privacy
- **Schema Validation:** Validate every request body, query, and param with **Zod** (stripping unknown fields to prevent mass-assignment attacks).
- **HTTP Hardening:** Enable strict `Content-Security-Policy` via Helmet, lock CORS to explicit production origins, and reduce global JSON body size limit from `4mb` to `100kb` (raising only on specific upload routes).
- **Immutable Audit Logs:** Revoke `UPDATE` and `DELETE` permissions on `audit_logs` at the PostgreSQL role level (remove any audit-clear helper in production).
- **RA 10173 Controls:** Record explicit consent timestamps, mask PII (phone numbers, emails, addresses) in logs, encrypt sensitive PII at rest, and run scheduled data-retention/anonymization jobs.

---

## 6. Observability & Operational Reliability

- **Structured Logging:** Use **Pino** JSON logging with `requestId`, `userId`, `organizationId`, and latency metrics—with automatic redaction of `authorization`, `password`, `token`, and PII fields.
- **Error Tracking & SLOs:** Integrate **Sentry** across API, Web, and Mobile. Monitor booking-to-assignment latency, WebSocket disconnect rates, payment webhook failures, and DB p95 query times.
- **Automated Migrations & CI/CD:** Manage schema changes via versioned SQL migrations executed in CI/CD before rolling out new API replicas.
- **Backups:** Enable PostgreSQL **Point-in-Time Recovery (PITR)** and automated daily backups with periodic restore drills.

---

## 7. Phased Migration Roadmap from Current Codebase

| Phase | Focus | Concrete Engineering Actions |
| :--- | :--- | :--- |
| **Phase 1: Production Security Baseline** | Eliminate immediate risks in the current Express backend | 1. Lock down `/api/auth/demo-accounts` when `ALLOW_DEMO_SWITCH=false`.<br>2. Fail fast on missing/weak `JWT_SECRET`.<br>3. Authenticate WebSockets and replace global broadcasts with room-scoped events.<br>4. Verify PayMongo/Maya webhooks against `req.rawBody` + timestamp window.<br>5. Add Redis-backed rate limiting, `zod` validation, strict CSP, and remove audit-log deletion. |
| **Phase 2: Database & State Refactor** | Remove the `store.js` bottleneck & enable horizontal scale | 1. Replace `store.js` full-table reads/writes with per-domain SQL repositories (Drizzle + Postgres).<br>2. Add `SELECT ... FOR UPDATE SKIP LOCKED` transactions for driver/EV dispatch.<br>3. Move OTPs, password resets, and WS Pub/Sub to Redis (`ioredis`).<br>4. Migrate Express routes into a TypeScript **NestJS** modular monolith (or structured Fastify TS). |
| **Phase 3: Native Mobile & Real-Time Scale** | Launch reliable driver/passenger mobile apps & multi-org scale | 1. Stand up Turborepo monorepo with shared `@buktramco/schemas` and `@buktramco/domain`.<br>2. Ship Passenger & Driver apps in **React Native (Expo)** with native background GPS & FCM/APNs push.<br>3. Move live EV tracking to **Redis GEO** + **BullMQ** batched PostGIS telemetry.<br>4. Deploy 2+ always-on API replicas behind Cloudflare + PgBouncer/Supavisor with PITR & Sentry. |
