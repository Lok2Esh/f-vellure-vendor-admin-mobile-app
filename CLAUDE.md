# CLAUDE.md — Vellure Vendor Mobile App (`f-vellure-vendor-admin-mobile-app`)

Certified documentation entry point for AI assistants. Read this file first before editing or reasoning about the vendor mobile app.

## Project Identity & Stack
- **Package**: `vellure-vendor-mobile` (`1.0.0`, private) — Expo / React Native (web-verified local pilot).
- **Entry Point**: `index.ts` → `registerRootComponent(App)` from `src/App.tsx`.
- **Expo Config** (`app.json`): Name `Vellure Vendor`, slug `vellure-vendor`, portrait orientation, light UI style, Metro web bundler (`"bundler": "metro"`).
- **Versions** (`package.json`): `expo ~54.0.0`, `react 19.1.0`, `react-dom 19.1.0`, `react-native 0.81.5`, `react-native-web ~0.21.0`, `expo-status-bar ~3.0.9`, `@react-native-community/datetimepicker 8.4.4`, `typescript ~5.9.2`.
- **TypeScript** (`tsconfig.json`): Extends `expo/tsconfig.base` with `strict: true`, `noUncheckedIndexedAccess: true`, `lib: ["ES2021", "DOM"]`, covering `index.ts` and `src/**/*.ts(x)`.
- **Metro** (`metro.config.js`): Watches sibling `../f-vellure-user-mobile-app/node_modules` if present; `maxWorkers = 2`.

## Ports, Commands & Backend Target
- **Dev Server / Web Preview**: `http://localhost:8082` (or `http://127.0.0.1:8082`).
  - `npm run start` → `expo start --localhost --port 8082`
  - `npm run web` → `expo start --web --localhost --port 8082`
  - `npm run typecheck` → `tsc --noEmit` (or `node node_modules/typescript/bin/tsc --noEmit`)
  - Offline web startup (PowerShell): `$env:EXPO_OFFLINE='1'; node node_modules/expo/bin/cli start --web --localhost --port 8082`
- **Node Modules Junction Note**: On shared checkouts, `node_modules` may be a directory junction to `../f-vellure-user-mobile-app/node_modules`. Do not run `npm install` into a junction.
- **Backend Target**: Loopback pilot only at `http://127.0.0.1:4100/api` (`src/api.ts`), 12,000 ms request timeout via `AbortController`. Photos resolve via `http://127.0.0.1:4100` + `/api/photos/...`.

## Ownership, Auth & Permission Boundaries
- **Memory-Only Token**: Session `token` lives only in React state inside `src/App.tsx`. Never persist tokens to storage. Signing out increments `generation` and `requestGeneration` refs to discard in-flight responses and clears all state.
- **Local-Only Test Credentials** (`src/features/Auth.tsx`):
  - Email must match `/^[^\s@]+@[^\s@]+\.(?:test|example)$/` (max 254 chars, trimmed & lowercased).
  - Password must be `8..128` chars.
  - Registration requires `displayName` trimmed length `>= 2` (max 100 chars).
  - `Enter legacy demo` explicitly calls `POST /api/session` with `{ role: 'vendor' }` (shared regression persona labeled `Legacy demo vendor`).
- **Role & Ownership Isolation**:
  - Vendors only read/write listings and service requests scoped to their Bearer token on the backend.
  - Vendors **cannot** approve or publish any listing (server assigns `'pending'` on `POST /api/vendor/listings`; customers only see `'approved'`).
  - **Requests & Chat Gating** (`src/features/Inbox.tsx`):
    - Only `'pending'` requests allow `Accept` / `Decline` (decline requires 2-step confirmation).
    - Chat (`GET/POST /api/requests/:id/chat`, polled every 3000 ms) is only available when `status` is `'accepted'` or `'booked'`.
    - Offers (`POST /api/requests/:id/offer`) are only editable when `status === 'accepted'`; new offers require fresh customer agreement before checkout.
    - `item.payment` (`paid` / `failed`, `simulated: true`) is strictly display-only.

## Image, Aspect Ratio & UI Rules
- Preserve meaningful alt text (`accessibilityLabel`) and original portfolio aspect ratios when presenting images (`COMPONENTS.md`).
- Listing creation (`src/features/Listings.tsx` + `src/components/Gallery.tsx`):
  - Requires **at least 5 distinct photos** (max **10** per draft) and a positive fixed INR price (converted to integer paise).
  - Web file upload (`Platform.OS === 'web'`) accepts `image/jpeg` and `image/png`, `<= 2_000_000` bytes (2 MB) each, max 5 files per chooser selection; native direct file upload is disabled in this pilot.
- Reuse `src/components/ui.tsx` primitives (`Action`, `Card`, `Copy`, `Field`, `ChoicePicker`, `ChoiceChips`, `Badge`, `Notice`, `Reveal`) and `src/theme.ts` tokens (`color`, `text`, `spacing`). Never inline competing themes or use untyped `any`.
- Keep existing mobile vendor UI unchanged unless explicitly requested or fixing a reproducible blocker (`COMPONENTS.md`).

## Documentation Map
- [AGENTS.md](./AGENTS.md) — Universal AI entry point (mirrors key rules & navigation).
- [COMPONENTS.md](./COMPONENTS.md) — Preserved app rules + full component registry.
- [FUNCTIONS.md](./FUNCTIONS.md) — Every exported function, API method, formatter, and validator in `src/`.
- [TYPES_AND_THEMES.md](./TYPES_AND_THEMES.md) — All types/interfaces (`src/models.ts` + backend contracts), theme tokens (`src/theme.ts`), INR/paise & date formats.
- [src/SRC.md](./src/SRC.md) — Detailed breakdown of `App.tsx`, `api.ts`, `models.ts`, and `theme.ts`.
- [src/components/COMPONENTS.md](./src/components/COMPONENTS.md) — Shared UI primitives (`ui.tsx`) and `Gallery.tsx`.
- [src/features/FEATURES.md](./src/features/FEATURES.md) — `Auth.tsx`, `Inbox.tsx`, `Listings.tsx` components, state, endpoints, permissions.
- [scripts/SCRIPTS.md](./scripts/SCRIPTS.md) — Playwright smoke and visual acceptance scripts.
- [README.md](./README.md) — Local pilot setup and QA notes.
