# src/SRC.md — Core App Shell, API Adapter, Models & Theme

Covers `src/App.tsx`, `src/api.ts`, `src/models.ts`, and `src/theme.ts`.

---

## 1. `src/App.tsx` — Vendor Shell & Polling Controller

Default-exported root component `App()`.

### Layout & Breakpoints
- `wide = useWindowDimensions().width >= 800`
- Max container width: `1120` (`authBound`: `940` when signed out).
- Top bar (`styles.top`): Brand (`Vellure` | `Partner Studio`), `Sign out` quiet compact `Action` when signed in, or `<Badge status="local">Local preview</Badge>` when signed out.
- Navigation bar (`styles.navigation`, rendered only when `!!token`):
  - Two tabs (`accessibilityLabel="Vendor navigation"`):
    1. `{ id: 'listings', name: 'Listings' }`
    2. `{ id: 'inbox', name: 'Requests' }` (shows `<Badge status="pending">{String(pendingCount)}</Badge>` when `pendingCount > 0`)
  - Tab switches call `go(next)` which sets `section` and triggers `refreshListings()` or `refreshInbox()`.
  - `useEffect` scrolls `scrollRef` to `{ y: 0, animated: false }` whenever `token` or `section` changes.

### State & Refs
| Variable / Ref | Type | Initial Value | Purpose |
| --- | --- | --- | --- |
| `scrollRef` | `RefObject<ScrollView \| null>` | `null` | Scrolls top on sign-in/out or tab switch |
| `section` | `Section` | `'listings'` | Active tab (`'listings'` \| `'inbox'`) |
| `token` | `string` | `''` | Memory-only Bearer session token |
| `vendorName` | `string` | `''` | Header greeting (`'Legacy demo vendor'` for demo, else `session.vendorName ?? 'Vendor'`) |
| `listings` | `Listing[]` | `[]` | Vendor's own listings |
| `library` | `string[]` | `[]` | Backend sample photo relative URLs |
| `categories` | `Category[]` | `[]` | Available categories from `/categories` |
| `requests` | `ServiceRequest[]` | `[]` | Vendor's incoming requests |
| `error` | `string` | `''` | Sign-in/registration error shown inside `AuthScreen` |
| `feedError` | `string` | `''` | Background refresh/feed error shown as `<Notice failed>` |
| `loading` | `boolean` | `false` | Auth/bootstrap loading indicator |
| `generation` | `MutableRefObject<number>` | `0` | Stale-request guard for auth bootstrap & `refreshListings` |
| `requestGeneration` | `MutableRefObject<number>` | `0` | Stale-request guard for `refreshInbox` & 3s polling |

### Derived Counts (Displayed in Workspace Header)
- `pendingCount = requests.filter(item => item.status === 'pending').length` → `"New requests"`
- `approvedCount = listings.filter(item => item.status === 'approved').length` → `"Live"`
- `reviewCount = listings.filter(item => item.status === 'pending').length` → `"In review"`

### Lifecycle & Screen Flow
1. **Unauthenticated (`!token`)**: Renders `<AuthScreen enter={enter} busy={loading} error={error} clearError={() => setError('')} />`.
2. **`enter(intent: Entry)`**:
   - Increments `generation.current`, sets `loading = true`, clears `error`.
   - Calls `vendorApi.demo()`, `vendorApi.register(intent.body)`, or `vendorApi.login(intent.body)`.
   - Fetches `Promise.all([vendorApi.categories(), vendorApi.listings(session.token), vendorApi.library(session.token), vendorApi.requests(session.token)])`.
   - If `cycle === generation.current`, populates state, sets `section = 'listings'`, sets `token`, clears `feedError`.
3. **Inbox Polling**: While `token` is truthy, `setInterval(() => void refreshInbox(), 3000)` polls `GET /api/requests`. Cleanup increments `requestGeneration.current` and clears interval.
4. **`signOut()`**: Increments both `generation.current` and `requestGeneration.current`, resets all state to defaults, clears token from memory.

---

## 2. `src/api.ts` — Loopback HTTP Adapter

- **Base URL**: `const api = 'http://127.0.0.1:4100/api'`
- **Envelope**: Expects `ApiResult<T>` (`{ data: T } | { error: string }`). Never returns mock data on failure.
- **Timeout**: `12000` ms via `AbortController`. Network `TypeError` or `AbortError` throws `'Could not reach the local Vellure API on port 4100.'`.
- **`photoUri(relative: string): string`**: Returns `'http://127.0.0.1:4100' + relative` when `relative.startsWith('/api/photos/')`, else `''`.
- **`path(id: string)`**: Internal helper returning `'/requests/' + encodeURIComponent(id)`.
- **`vendorApi`**:
  - `demo()`, `register(body)`, `login(body)`, `categories()`, `listings(token)`, `library(token)`, `photo(token, dataUrl)`, `submit(token, body)`, `requests(token)`, `decide(token, id, decision)`, `messages(token, id)`, `chat(token, id, text)`, `offer(token, id, pricePaise)`.
  - See [../FUNCTIONS.md](../FUNCTIONS.md) for exact routes, HTTP methods, and types.

---

## 3. `src/models.ts` — Contracts, Options & Formatters

- Re-exports type-only models from `../../vellure-backend/local-pilot/models`:
  `Category`, `Listing`, `ListingDraft`, `ServiceRequest`, `Session`, `ChatMessage`, `ApiResult`, `VendorSession`, `VendorCredentials`, `VendorRegistration`, `ServiceType`, `WeddingFunctionId`.
- Defines local types: `Section`, `ListingForm`, `Status`, `ChoiceOption`.
- Exports constants: `emptyListing`, `serviceLabels`, `functionLabels`, `serviceOptions`, `functionOptions`.
- Exports helpers: `labelStatus`, `categoryPath`, `formatPrice`, `parsePrice`, `describeError`, `dateLabel`.
- See [../TYPES_AND_THEMES.md](../TYPES_AND_THEMES.md) and [../FUNCTIONS.md](../FUNCTIONS.md) for full signatures.

---

## 4. `src/theme.ts` — Design Tokens

Exports `color`, `text`, and `spacing` (`as const`) for the ivory/burgundy/brass palette. See [../TYPES_AND_THEMES.md](../TYPES_AND_THEMES.md) for the exact token table.
