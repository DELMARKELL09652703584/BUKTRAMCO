# UI design system

Design references and interface rules live here. Keep implementation tokens in `frontend/src/styles/tokens.css` and reusable UI components in `frontend/src/components/ui`.

## Principles

- Use the forest green, mint, sand and line tokens for the cooperative visual identity.
- Keep status colors and labels consistent through the shared `StatusBadge` component.
- Use Tailwind utilities for responsive layouts and visible keyboard focus states.
- Mark map previews, battery readings and payments as demo data; request browser GPS only after a user action.

See [`portal-permissions.md`](portal-permissions.md) for the separate portal scopes, staff profiles, folder ownership and permission enforcement boundary. See [`presentation-guide-review.md`](presentation-guide-review.md) for a slide-by-slide implementation check against the board guide.
