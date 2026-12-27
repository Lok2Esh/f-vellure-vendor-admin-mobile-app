# scripts/SCRIPTS.md — Playwright Smoke & Visual Acceptance Scripts

All scripts run against a live local backend (`http://127.0.0.1:4100/api`) and live Expo web preview (`http://127.0.0.1:8082`). They launch headless Chrome via Playwright imported from `../../f-vellure-vendor-admin-web-app/node_modules/playwright` (or `@playwright/test`), with `reducedMotion: 'reduce'`, and assert zero uncaught `pageerror` events.

---

## 1. `scripts/vendor-ui-smoke.cjs`
- **Command**: `node scripts/vendor-ui-smoke.cjs`
- **Viewports Tested**: `320×850`, `390×850`, `1280×850`.
- **Coverage**:
  - Signs in via `Enter legacy demo`.
  - Verifies no horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
  - Opens `Add service`, fills `Service name`, picks a category matching `/\/ Havan$/` via `Category` `ChoicePicker`, verifies width safety.
  - Submits incomplete form and asserts validation text matching `/Enter the service name/`.
  - Cancels editor, switches to `Requests` tab, verifies `'Service requests'` heading and width safety.
- **Side Effects**: Does **not** create listings on the backend.

---

## 2. `scripts/vendor-account-smoke.cjs`
- **Command**: `node scripts/vendor-account-smoke.cjs`
- **Viewport Tested**: `390×844`.
- **Coverage**:
  - Tests toggling between `Create vendor account` and `Back to sign in`.
  - Validates `.test`/`.example` email enforcement (`fake-address@invalid.invalid` → error matching `/Use a made-up email ending/`).
  - Registers a timestamped `.test` vendor (`Wedding Test Studio <ts>`, `studio-<ts>@vellure.test`).
  - Opens `Add service`, selects `Wedding` category, sets `Wedding service type` to `Catering`, toggles `Mehndi` and `Ladies Sangeet` checkboxes (`aria-checked` assertions), verifies no horizontal overflow.
  - Switches category to `/\/ Havan$/` and back to `Wedding`, asserting `Mehndi` checkbox reset (`aria-checked === 'false'`).
  - Re-selects wedding options, fills listing (`15000` INR), tests `Add five sample photos`, `Remove photo 1`, `Select library photo 1`, and web file chooser upload using `../../vellure-backend/local-pilot/photos/01-havan-kund.jpg` (`1 photo(s) added to this draft`).
  - Submits listing, refreshes listings, opens/hides `View gallery` (`Photo 5`), verifies `Service type: Catering` and `Wedding functions: Mehndi, Ladies Sangeet`.
  - Signs out, signs back in with the created `.test` account, confirms listing persists.
  - Signs out, enters `Enter legacy demo`, and asserts the newly created listing is **not** visible (`count() === 0`), verifying vendor isolation.
- **Side Effects**: Leaves one newly registered `.test` vendor account with one pending test listing in the local pilot database.

---

## 3. `scripts/vendor-workspace-acceptance.cjs`
- **Command**: `node scripts/vendor-workspace-acceptance.cjs`
- **Viewports Tested**: `mobile` (`390×844`), `desktop` (`1280×850`).
- **Setup & Cleanup**:
  - Registers a temporary `.test` vendor (`Studio Juniper | QA`) via HTTP, logs in as `admin` and `customer` demo sessions, creates two `wedding` listings (`decor`, `['wedding']`, `1250000` paise), approves both as admin, and creates two customer requests (`accept`, `decline`).
  - In `finally`, rejects both test listings as admin so they leave the customer catalogue.
- **Coverage**:
  - Captures screenshots into `../../.vellure-local/verification/` (`vendor-after-auth-<mode>.png`, `vendor-after-list-<mode>.png`, `vendor-after-inbox-<mode>.png`, `vendor-after-request-<mode>.png`).
  - On `mobile`:
    - Opens `accept` request, clicks `Accept`, verifies `Send message` is visible and initially disabled, sends a chat message and verifies it renders.
    - Enters `'bad'` in `Offer price (INR)`, verifies `'Enter a valid amount in INR.'`; enters `'11500'`, sends offer, verifies `'Offer sent'` notice and backend `offer.pricePaise === 1150000`.
    - Navigates back, opens `decline` request, tests `Decline` → `Keep request` (cancels confirmation), then `Decline` → `Confirm decline`, verifying `'Request declined.'`, backend `status === 'declined'`, and absence of `Send message`.
  - On `desktop`:
    - Re-opens `accept` request and confirms persisted chat message is visible.
  - Tests `Back to requests`, `Listings` tab, width safety (`scrollWidth <= innerWidth`), zero `pageerror`s, and `Sign out`.
