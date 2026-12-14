# Portal and application boundaries

Each interface has a separate entry view and a scoped set of features. The current portal selector in the top bar is a prototype preview control, not account sign-in.

| Portal / application | Intended scope | Main interface features |
| --- | --- | --- |
| **Super Admin** | All organizations and platform accounts | Platform overview, organization directory and portal permission reference |
| **Admin/Client** | One assigned cooperative or client organization | Operations overview, dispatch, fleet/driver oversight, payment reconciliation and reports |
| **User** | The signed-in user's records | Ride booking, own trip tracking/history, own payments and profile/safety settings |
| **Driver Mobile App** | One authenticated driver's assigned work | Shift availability, assigned trip actions, assigned vehicle status and own earnings |

Within the Admin/Client portal, the demo also previews three narrower staff profiles: **Management** (operations, fleet/driver oversight and reports), **Dispatch** (booking queue, assignment and fleet/driver read access), and **Finance** (payment ledger, receipt reconciliation and ledger export). The Super Admin access screen lists those grants. The User and Driver interfaces remain separate top-level portals.

## Frontend organization

- `frontend/src/features/super-admin/` contains the platform administration portal.
- `frontend/src/features/admin/` contains the Admin/Client portal shell and cooperative dashboard.
- `frontend/src/features/dispatch/` contains the Admin/Client dispatch workspace.
- `frontend/src/features/passenger/` contains the User-facing rider interface.
- `frontend/src/features/driver/` contains the phone-first Driver Mobile App interface.
- `frontend/src/app/permissions.js` defines the prototype role-to-permission map; `App.jsx` and the feature screens use it to gate portal routes and sensitive controls.
- `backend/src/` is reserved for API configuration, middleware, routes and services. `ui-design/` holds design references and interface policy separately from application code.

## Enforcement boundary

The portal selector and Admin/Client staff-role selector are demo previews, not sign-in. Frontend checks improve the screen separation, but they do not secure data. When authentication and the API are added, the server must derive the role and organization/owner identity from the signed-in account, check every read and write, and return only that account's or organization's records. A client must not gain access by changing browser state or calling an endpoint directly.
