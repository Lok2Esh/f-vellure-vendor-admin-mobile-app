# Vellure vendor app · local pilot

This Expo/React Native app is a distinct role-specific client. It uses only the loopback pilot at http://127.0.0.1:4100/api and no real payment or notification service. All test roles here are fictional. Do not enter personal contact or banking information.

## Run

Start the sibling backend's local pilot, then run `npm run web` here and open http://localhost:8082. Existing dependencies may be reused via the setup command below on the shared development checkout; standalone workspaces can install the dependencies specified in package.json. Do not make dependency installs into a sibling node_modules junction: remove the junction using your normal workspace procedure before changing versions, or use a fresh checkout.

```powershell
if (-not (Test-Path node_modules)) {
  New-Item -ItemType Junction -Path node_modules -Target (Resolve-Path ../f-vellure-user-mobile-app/node_modules).Path | Out-Null
}
$env:EXPO_OFFLINE='1'
node node_modules/expo/bin/cli start --web --localhost --port 8082
```

Type-check with `node node_modules/typescript/bin/tsc --noEmit`. This development profile binds to loopback; the local web runner is the verified target. A phone is not assumed to be able to reach the laptop's loopback.

## Dashboard and forms

- **src/App.tsx** is the vendor shell and refresh controller. It obtains a fresh vendor test session and polls owned requests. No user-submitted records are saved in the UI as a substitute for the API.
- **src/features/Listings.tsx** creates a draft using the common form controls and actual API-supplied categories; requires at least 5 distinct photos and a fixed positive INR price. The server decides its publication status. **src/components/Gallery.tsx** shares listing display and image selection. Local sample assets are from the backend library; JPEG/PNG file upload works in the web surface. Native direct file upload is not enabled in this pilot.
- **src/features/Inbox.tsx** displays incoming requests, supports accept/decline, and separates an accepted request from a booked one. Chat requires acceptance. Vendor offer updates require fresh customer agreement. Test payment status is display-only in the vendor app.
- **src/components/ui.tsx** owns Action (including press state and transform-free disabled state), Card, Copy, Field, ChoicePicker, Badge, Notice and Reveal. Reuse these on every new feature screen. Reveal respects reduced motion; important status updates remain readable without animation.
- **src/theme.ts** owns ivory, wine and brass colors, contrast-aware text tokens and spacing. Page components should not inline a competing theme.
- **src/models.ts** re-exports shared backend contracts using type-only imports, defines UI-only state and handles price conversion (integer paise), category breadcrumb and date formatting. Never use an untyped `any` for a handler or API record.
- **src/api.ts** is the only HTTP adapter and validates the common response envelope; its local session token is memory-only. Timeout or backend failure is shown as an error, not replaced by mock business data.

## Acceptance checks

Browser tests cover the main layout, forms, hierarchy and requests at 320, 390 and 1280 CSS pixels using reduced motion. Run `node scripts/vendor-ui-smoke.cjs` while the local API and vendor preview are running; Chrome and the sibling web project's Playwright are required. This smoke test does not create listings. The cross-role approval, chat and payment simulation belong to the shared end-to-end test.

## Change history

- Initial local pilot: established reusable UI primitives, type models, listing workflow and request/offer/chat screens.


## Vendor identity and wedding matching

- At startup, sign in to your vendor workspace or choose **Create vendor account**. Use only a fictional name, a made-up .test or .example email, and a throwaway password of 8-128 characters. **Enter legacy demo** explicitly enters the shared regression persona; it is not a real-account login.
- The app keeps the loopback session token in memory. **Sign out** clears the current workspace and its in-flight client reads. The local pilot has no token-revocation endpoint; keep it on loopback. Listings and requests are scoped by the backend to the selected vendor identity.
- Wedding listings can specify a service type and select one or more supported wedding functions. These use shared API union types and are omitted when not selected. Customers see only approved listings. Requests display the booked function when the backend returns it.
- Reuse Field for both regular and masked inputs, ChoicePicker for a single option, and ChoiceChips for independent, accessible multiple selections; labels and ID guards live in src/models.ts.
Run node scripts/vendor-account-smoke.cjs against the updated local API and vendor preview to exercise account creation, wedding metadata controls, sign-out, and sign-in. The test leaves an invented local .test account with one clearly labeled pending test listing.


## Partner Studio visual QA
The shared shell keeps listings and requests in a compact navigation bar. Status totals come from the signed-in vendor's catalogue and inbox. The desktop catalogue uses two columns; mobile uses a single reading order. Request rows open directly with no duplicate inert controls. Local-only credential requirements and simulated payment notes remain visible at sign-in.

Run node scripts/vendor-workspace-acceptance.cjs for the separate visual acceptance at 390 and 1280 px. It uses fictional local records and exercises accept, decline, keep, private chat, validated offers, navigation and sign-out. It captures the live app after each run in the workspace verification folder; no native Android/iOS device is assumed. The existing UI and account smoke scripts cover narrow widths, gallery selection/upload and vendor isolation.
