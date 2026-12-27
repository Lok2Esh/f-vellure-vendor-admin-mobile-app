# AGENTS.md — Vellure Vendor Mobile App (`f-vellure-vendor-admin-mobile-app`)

Universal AI agent guide (Claude, Gemini, ChatGPT, Codex) for the Vellure Vendor Partner Studio app.

## Quick Reference
- **Stack**: Expo `~54.0.0` / React `19.1.0` / React Native `0.81.5` / `react-native-web ~0.21.0` / TypeScript `~5.9.2` (`strict: true`, `noUncheckedIndexedAccess: true`).
- **Entry & Port**: `index.ts` → `src/App.tsx`, served on `http://localhost:8082` (`npm run web` / `npm run start`).
- **Typecheck**: `npm run typecheck` (`tsc --noEmit`).
- **Backend API**: Loopback only at `http://127.0.0.1:4100/api` (`src/api.ts`, 12s `AbortController` timeout). Photo URLs starting with `/api/photos/` resolve against `http://127.0.0.1:4100`.
- **Shared Contracts**: Imported via type-only imports in `src/models.ts` from `../../vellure-backend/local-pilot/models`.
- **Design System**: Cross-app guidelines live in `../DESIGN_SYSTEM.md`; local tokens live in `src/theme.ts`; UI primitives live in `src/components/ui.tsx`.

## Non-Negotiable Rules
1. **Auth & Isolation**:
   - Auth tokens are memory-only in `App.tsx` state. Never persist tokens or replace backend failures with mock data.
   - Sign-in/registration requires `.test` or `.example` email (`<= 254` chars) and `8..128` char password; registration requires `displayName >= 2` chars.
   - `Enter legacy demo` signs into the shared regression persona (`POST /api/session` `{ role: 'vendor' }`).
   - Vendors cannot approve/publish listings (own or others'). Server controls listing `status`.
2. **Requests, Chat & Offers**:
   - Inbox polls `GET /api/requests` every `3000` ms while authenticated.
   - `Accept` / `Decline` (with 2-step confirmation) are available only when `status === 'pending'`.
   - Chat polls `GET /api/requests/:id/chat` every `3000` ms only when `status === 'accepted' | 'booked'`.
   - Offers (`POST /api/requests/:id/offer`) are editable only when `status === 'accepted'` and require fresh customer agreement before checkout.
   - Payment (`item.payment`) is simulated and display-only.
3. **Images, Aspect Ratio & Forms**:
   - Preserve meaningful `accessibilityLabel` / alt text and original portfolio aspect ratios (`COMPONENTS.md`).
   - Listings require `>= 5` distinct photos (max `10`) and a valid positive INR price (`parsePrice` → integer paise).
   - Web file upload accepts JPEG/PNG `<= 2 MB` (`2_000_000` bytes), up to 5 files per chooser open; native upload is not enabled.
   - Wedding metadata (`serviceType`, `functionIds`) is optional, shown only when `categoryId === 'wedding'`, and reset when changing categories.
4. **Code Discipline**:
   - Never use untyped `any` for handlers or API records.
   - Reuse `src/components/ui.tsx` and `src/theme.ts` tokens; do not inline competing palettes.
   - Keep mobile vendor UI unchanged unless explicitly requested or fixing a reproducible blocker (`COMPONENTS.md`).

## Certified Documentation Index
| File | Scope |
| --- | --- |
| [CLAUDE.md](./CLAUDE.md) | Primary stack, ports, permissions, image rules, links |
| [COMPONENTS.md](./COMPONENTS.md) | Preserved guidelines + full component registry |
| [FUNCTIONS.md](./FUNCTIONS.md) | Exported functions, API client methods, validators, formatters |
| [TYPES_AND_THEMES.md](./TYPES_AND_THEMES.md) | All models, types, theme tokens, INR/paise & date formats |
| [src/SRC.md](./src/SRC.md) | `App.tsx`, `api.ts`, `models.ts`, `theme.ts` internals & state flow |
| [src/components/COMPONENTS.md](./src/components/COMPONENTS.md) | `ui.tsx` primitives & `Gallery.tsx` props/variants |
| [src/features/FEATURES.md](./src/features/FEATURES.md) | `Auth.tsx`, `Inbox.tsx`, `Listings.tsx` screens & boundaries |
| [scripts/SCRIPTS.md](./scripts/SCRIPTS.md) | Playwright smoke & visual acceptance scripts |
| [README.md](./README.md) | Local pilot setup, junction warning, change history |
