# FUNCTIONS.md — Functions, API Methods, Formatters & Validators

Complete reference of every exported symbol, internal helper, HTTP call, formatter, and validation rule in `src/`.

---

## 1. HTTP Client (`src/api.ts`)

Base API constant: `const api = 'http://127.0.0.1:4100/api'`

### Internal Helpers
- `call<T>(route: string, token?: string, body?: object): Promise<T>`
  - Sets `Accept: 'application/json'`, `Authorization: 'Bearer ' + token` (if `token`), `Content-Type: 'application/json'` (if `body`).
  - Uses `AbortController` with a `12000` ms timeout.
  - Sends `POST` when `body` is provided, otherwise `GET`.
  - Parses JSON as `ApiResult<T>`:
    - If `'error' in data` → throws `new Error(data.error)`.
    - If `!response.ok || !('data' in data)` → throws `new Error('The local API returned an unexpected response.')`.
  - Catches `TypeError` or `AbortError` → throws `new Error('Could not reach the local Vellure API on port 4100.')`.
- `path(id: string): string` → returns `'/requests/' + encodeURIComponent(id)`.

### Exported Functions & Objects
- `photoUri(relative: string): string`
  - If `relative.startsWith('/api/photos/')`, returns `'http://127.0.0.1:4100' + relative`; otherwise returns `''`.
- `vendorApi`:
  | Method | HTTP & Route | Auth | Body / Params | Return Type |
  | --- | --- | --- | --- | --- |
  | `demo()` | `POST /api/session` | None | `{ role: 'vendor' }` | `Promise<Session>` |
  | `register(body)` | `POST /api/vendor/register` | None | `VendorRegistration` | `Promise<VendorSession>` |
  | `login(body)` | `POST /api/vendor/login` | None | `VendorCredentials` | `Promise<VendorSession>` |
  | `categories()` | `GET /api/categories` | None | — | `Promise<Category[]>` |
  | `listings(token)` | `GET /api/vendor/listings` | Bearer | — | `Promise<Listing[]>` |
  | `library(token)` | `GET /api/vendor/photo-library` | Bearer | — | `Promise<string[]>` |
  | `photo(token, dataUrl)` | `POST /api/vendor/photos` | Bearer | `{ dataUrl }` | `Promise<{ url: string }>` |
  | `submit(token, body)` | `POST /api/vendor/listings` | Bearer | `ListingDraft` | `Promise<Listing>` |
  | `requests(token)` | `GET /api/requests` | Bearer | — | `Promise<ServiceRequest[]>` |
  | `decide(token, id, decision)` | `POST /api/requests/:id/decision` | Bearer | `{ decision: 'accepted' \| 'declined' }` | `Promise<ServiceRequest>` |
  | `messages(token, id)` | `GET /api/requests/:id/chat` | Bearer | — | `Promise<ChatMessage[]>` |
| `chat(token, id, text)` | `POST /api/requests/:id/chat` | Bearer | `{ text }` | `Promise<ChatMessage>` |
  | `offer(token, id, pricePaise)` | `POST /api/requests/:id/offer` | Bearer | `{ pricePaise }` | `Promise<ServiceRequest>` |

---

## 2. Models, Formatters & Helpers (`src/models.ts`)

- `emptyListing(): ListingForm`
  - Returns `{ title: '', description: '', city: '', categoryId: '', price: '', photos: [], serviceType: '', functionIds: [] }`.
- `labelStatus(status: Status): string`
  - Maps `'pending' -> 'Pending'`, `'approved' -> 'Live'`, `'rejected' -> 'Rejected'`, `'accepted' -> 'Accepted'`, `'declined' -> 'Declined'`, `'booked' -> 'Booked'`.
- `categoryPath(category: Category, categories: Category[]): string`
  - Recursively walks `category.parentId` to build `'Parent / Child'` breadcrumb string.
- `formatPrice(paise: number): string`
  - Uses `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(paise / 100)`.
- `parsePrice(value: string): number | null`
  - Trims and strips all commas (`','`).
  - Validates against `/^\d{1,8}(\.\d{1,2})?$/`.
  - Converts to integer paise: `Number(rupee) * 100 + Number(fraction.padEnd(2, '0'))`.
  - Returns `price` only if `Number.isSafeInteger(price) && price > 0`; otherwise `null`.
- `describeError(error: unknown): string`
  - Returns `error.message` if `error instanceof Error`, else `'Something went wrong. Please try again.'`.
- `dateLabel(value: string): string`
  - If `value.length === 10` (YYYY-MM-DD), appends `'T12:00:00'` before constructing `Date` to avoid timezone day-shift.
  - Formats valid dates with `Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })`; falls back to raw `value` if `NaN`.

---

## 3. Screen & Component Functions & Validation Checks

### `src/App.tsx`
- `App()` (default export):
  - `enter(intent: Entry)`: Increments `generation.current`; calls `demo` / `register` / `login`, then `Promise.all([categories, listings, library, requests])`. Discards result if `cycle !== generation.current`. Sets `vendorName` to `'Legacy demo vendor'` for `demo` or `session.vendorName ?? 'Vendor'`.
  - `signOut()`: Increments `generation.current` and `requestGeneration.current`; clears `section`, `token`, `vendorName`, `listings`, `library`, `categories`, `requests`, `error`, `feedError`, `loading`.
  - `refreshInbox()`: Increments `requestGeneration.current`; fetches `vendorApi.requests(token)` if `token` is non-empty. Also runs on a `3000` ms `setInterval`.
  - `refreshListings()`: Fetches `vendorApi.listings(token)` guarded by `generation.current`.
  - `go(next: Section)`: Switches tab and triggers `refreshListings()` or `refreshInbox()`.

### `src/features/Auth.tsx`
- `AuthScreen({ enter, busy, error, clearError })`:
  - `start(intent: Entry)`: Guarded by `busy || submitting.current` to prevent double-submit.
  - `select(next: 'login' | 'register')`: Switches mode and clears `displayName`, `password`, `validation`, and parent `error`.
  - `submit()` validation checks:
    1. `address = email.trim().toLowerCase()`: must match `/^[^\s@]+@[^\s@]+\.(?:test|example)$/` and `address.length <= 254`. Error: `'Use a made-up email ending in .test or .example.'`
    2. `password.length` must be `8..128`. Error: `'Enter a test password of 8 to 128 characters.'`
    3. When `mode === 'register'`, `displayName.trim().length >= 2`. Error: `'Enter a vendor display name of at least two characters.'`

### `src/features/Listings.tsx`
- `ListingsScreen({ token, categories, listings, library, onSaved })`:
  - `set(key, value)`: Updates a single field of `ListingForm`. Changing `categoryId` resets `serviceType: ''` and `functionIds: []`.
  - `submit()` validation checks:
    - Guarded by `if (busy) return`.
    - Requires non-empty trimmed `title`, `description`, `city`, non-empty `categoryId`, `parsePrice(form.price) !== null`, and `form.photos.length >= 5`.
    - Error: `'Enter the service name, description, city, category and a positive fixed price. Select at least five photos.'`
    - When `form.categoryId === 'wedding'`, conditionally includes `serviceType` (if set) and `functionIds` (if non-empty) in `ListingDraft`.
  - `upload(files: string[])`:
    - If `!files.length`, sets error `'Choose JPEG or PNG files, up to 2 MB each.'`.
    - Uploads each Data URL sequentially via `vendorApi.photo(token, file)`, deduplicating and capping `form.photos` at `10` items.

### `src/features/Inbox.tsx`
- `InboxScreen({ token, requests, onRefresh })` & internal `RequestDetails({ token, item, onRefresh, onBack })`:
  - `perform(action)`: Guarded by `if (busy) return`, clears `error`/`status`, awaits `action()`, calls `onRefresh()`.
  - `closeDecision(decision: 'accepted' | 'declined')`: Resets `leaving` confirmation flag and calls `vendorApi.decide(token, item.id, decision)`.
  - `sendMessage()`: Requires `message.trim()` non-empty; calls `vendorApi.chat(token, item.id, draft)` and deduplicates into `messages` state.
  - `sendOffer()`: Validates `parsePrice(price) !== null`; if `null`, sets error `'Enter a valid amount in INR.'`. Calls `vendorApi.offer(token, item.id, pricePaise)`.

### `src/components/Gallery.tsx`
- `Gallery({ photos, library, onChange, onUpload, busy })`:
  - `upload()` (internal, web-only): Creates hidden `<input type="file" multiple accept="image/jpeg,image/png">`, filters `file.size <= 2_000_000 && ['image/jpeg', 'image/png'].includes(file.type)`, slices `.slice(0, 5)`, converts to base64 Data URLs via `FileReader.readAsDataURL`, passes non-empty results to `onUpload?.(...)`.

### `src/components/ui.tsx`
- Exported components: `Action`, `Card`, `Copy`, `Field`, `ChoicePicker`, `ChoiceChips`, `Badge`, `Notice`, `Reveal`. See [src/components/COMPONENTS.md](./src/components/COMPONENTS.md).
