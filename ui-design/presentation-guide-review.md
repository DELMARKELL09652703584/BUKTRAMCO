# Board presentation guide review

Reviewed all 14 slides in `BUKTRAMCO_EV_Taxi_Board_Presentation_Guide.pptx` against the current frontend prototype. “Implemented” means present as a local demo workflow; it does not mean production-ready or connected to live services.

| Slide | Guide topic | Prototype status |
| --- | --- | --- |
| 1 | Formal proposal cover | Presentation material, not a portal requirement. |
| 2 | Business case and objectives | Operations, fleet, dispatch and finance screens demonstrate the proposed goals. The guide says the challenges still need validation with BUKTRAMCO. |
| 3 | Four connected workspaces and coverage | Adapted to the user's later structure: Super Admin, Admin/Client, User and Driver Mobile App. Dispatch is a staff workspace inside Admin/Client. The initial pilot area shown to users is Valencia City and Malaybalay City; wider areas remain subject to authority. |
| 4 | Passenger and driver journeys | User booking now includes a user-triggered browser GPS action, pilot landmark suggestions, a map-pin preview and demo fare estimate; trip tracking shows mock driver/unit details and ETA; payment history and feedback are present. Driver shift availability, assigned taxi, trip stages, meter fare, optional authorized discount, EV status and demo earnings are present. Real turn-by-turn navigation and Android packaging are not. |
| 5 | Cooperative command center | Admin/Client provides booking queue, manual assignment, hotline and street-hail entry, fleet status/map, activity analytics, finance ledger and reports. Fleet/GPS data are simulated; there is no live telemetry or remittance service. |
| 6 | Request-to-record workflow | Request, match, pickup, travel, settlement and ledger recording share local demo state. Street-hail trips use the same flow. Discount amount can be entered, but eligibility rules are not implemented. |
| 7 | EV Range Guard | Pickup estimate, distance to charging access and safety reserve are configurable in Dispatch and used to block unsuitable assignments. Defaults are demo values (2 km, 10 km and 10 km); BUKTRAMCO must validate them. This is decision support, not a vehicle safety system. |
| 8 | Hybrid payments | Phase I cash/QR Ph selection, a finance ledger and simulated QR reconciliation are present. There is no live merchant receipt connection. PayMongo/Maya, webhooks and automated reconciliation remain future options subject to approval. |
| 9 | Proposed architecture | React frontend is implemented. Backend is still a Node.js/Supabase/REST scaffold per the user's stack direction. No live API, WebSockets, PostGIS queries, Redis, backups, map/notification provider, payment gateway or EV API is connected. |
| 10 | Security, compliance and continuity | Portal and Management/Dispatch/Finance demo grants are separated in the frontend. The guide's privacy, encryption, audit-log, backup, regulatory and offline-buffering controls are not complete. Dispatch has a manual fallback workflow, but no offline queue/sync. No compliance certification is claimed. |
| 11 | Implementation path | Discovery, engineering, testing and pilot timeline are proposal planning, not implemented app features or a committed schedule. |
| 12 | Pilot evaluation | The Admin/Client management view now shows the six preliminary targets and pilot scope. They are targets only; the prototype does not measure or guarantee them. Baselines and usability feedback need pilot data. |
| 13 | Live demonstration | The local demo supports User booking → Admin/Client Dispatch → Driver Mobile App completion → Finance ledger reconciliation. GPS, maps, fares, EV data and payment records remain demo/local. |
| 14 | Board action | Representative, scope, commercial terms, SOW/MOA and Board approval are governance decisions outside the UI. Production should follow the signed scope and readiness review described in the guide. |

## Remaining decisions and production work

- The guide lists Node.js, REST, WebSockets, PostgreSQL/PostGIS and Redis. The user's later stack direction specifies Supabase and REST and defers backend setup. Supabase/Postgres remains the planned direction; whether PostGIS, realtime/WebSockets or Redis is needed should be settled during backend design.
- The Management, Dispatch and Finance selector is only a frontend preview. Real accounts, tenant isolation, driver assignment ownership and permission enforcement need authenticated server-side checks.
- Browser GPS is requested only after the user chooses **Use current location**. No external map service is connected; routes and fare estimates are illustrative.
- Privacy review, RA 10173 alignment, authorized fare/discount rules, vehicle and permit validation, LTFRB Region X confirmation, offline data recovery, backups, audit logging, payment provider fees and settlement terms require validation before a live pilot.
- The guide names driver login, charging coordination/downtime records and remittance oversight. The current interface only previews driver/vehicle status and earnings; these workflows need real requirements and backend records.
