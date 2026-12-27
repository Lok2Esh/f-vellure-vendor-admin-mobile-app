# src/features/FEATURES.md — Feature Screens, State & Permission Boundaries

Covers `Auth.tsx`, `Listings.tsx`, and `Inbox.tsx`.

---

## 1. `src/features/Auth.tsx` — Vendor Sign-In, Registration & Legacy Demo

### Exports
- `type Entry = { kind: 'demo' } | { kind: 'login'; body: VendorCredentials } | { kind: 'register'; body: VendorRegistration }`
- `AuthScreen({ enter, busy, error, clearError }: AuthProps)`
  - `AuthProps` (internal): `{ enter: (intent: Entry) => Promise<void>; busy: boolean; error: string; clearError: () => void }`

### Internal State & Refs
- `wide`: `useWindowDimensions().width >= 800`
- `mode`: `'login' | 'register'` (default `'login'`)
- `displayName`: `string` (`''`)
- `email`: `string` (`''`)
- `password`: `string` (`''`)
- `validation`: `string` (`''`)
- `submitting`: `useRef(false)` (prevents concurrent submissions alongside `busy`)

### API Endpoints Triggered (via `App.tsx` `enter`)
- `Enter legacy demo` → `POST /api/session` `{ role: 'vendor' }`
- `Sign in` → `POST /api/vendor/login` `{ email, password }`
- `Register vendor` → `POST /api/vendor/register` `{ displayName, email, password }`

### Validation & Security Boundaries
- Explicitly informs user: test accounts, simulated payments, and `"Use a made-up .test or .example email, not real credentials."`
- Email must match `/^[^\s@]+@[^\s@]+\.(?:test|example)$/` (`<= 254` chars, trimmed & lowercased).
- Password length `8..128`.
- Display name (register mode) trimmed length `>= 2`, input `maxLength={100}`.
- Switching modes via `Create vendor account` / `Back to sign in` clears `displayName`, `password`, `validation`, and parent `error`.

---

## 2. `src/features/Listings.tsx` — Catalogue & Service Editor

### Exports
- `ListingsScreen({ token, categories, listings, library, onSaved }: ListingsProps)`
  - `ListingsProps` (internal): `{ token: string; categories: Category[]; listings: Listing[]; library: string[]; onSaved: () => void }`

### Internal State
- `wide`: `useWindowDimensions().width >= 800` (2-column grid `tile: { width: '48.9%' }` on desktop; single column on mobile)
- `adding`: `boolean` (`false`) — switches between catalogue view and `Add a service` editor (`maxWidth: 760`)
- `form`: `ListingForm` (`emptyListing()`)
- `busy`: `boolean` (`false`)
- `error`: `string` (`''`)
- `confirmation`: `string` (`''`)
- `expanded`: `string | null` (`null`) — `listing.id` whose read-only `Gallery` is currently expanded

### API Endpoints Used
- `vendorApi.photo(token, file)` → `POST /api/vendor/photos` (uploads JPEG/PNG data URLs sequentially; updates `form.photos` up to `10`)
- `vendorApi.submit(token, draft)` → `POST /api/vendor/listings`
- Parent `onSaved()` → calls `refreshListings()` (`GET /api/vendor/listings`)

### Form Rules & Permission Boundaries
- **Categories**: Filters `categories.filter(c => c.selectable && c.status === 'active')` and formats labels with `categoryPath(c, categories)`.
- **Wedding Metadata**: Rendered only when `form.categoryId === 'wedding'`. Changing category resets `serviceType: ''` and `functionIds: []`. Both `serviceType` (`ChoicePicker` with `'Not specified'` option `id: ''`) and `functionIds` (`ChoiceChips`) are omitted from `ListingDraft` if empty.
- **Required Fields**: `title`, `description`, `city`, `categoryId`, `parsePrice(form.price) !== null`, and `form.photos.length >= 5`.
- **Approval Boundary**: Vendor submission sets status server-side to `'pending'`; vendor UI displays `'Under review'` badge for `'pending'` listings and notice `'Listing submitted for review. It stays private until approved.'`. Vendors have **no** approve/reject/publish action.
- **Images**: Cover photo (`listing.photos[0]`) renders with `width: '100%'`, `height: 168`, `resizeMode="cover"`, `accessibilityLabel={'Cover photo for ' + listing.title}`.

---

## 3. `src/features/Inbox.tsx` — Incoming Requests, Chat & Offers

### Exports
- `InboxScreen({ token, requests, onRefresh }: InboxProps)`
  - `InboxProps` (internal): `{ token: string; requests: ServiceRequest[]; onRefresh: () => void }`

### Internal Sub-component
- `RequestDetails({ token, item, onRefresh, onBack })` (rendered when `selected` matches a request in `requests`):
  - `wide`: `useWindowDimensions().width >= 870` (places Chat `flex: 2` and Offer `flex: 1` side-by-side)
  - State: `messages` (`ChatMessage[]`), `message` (`string`), `price` (`string`), `busy` (`boolean`), `error` (`string`), `status` (`string`), `chatError` (`string`), `leaving` (`boolean`, 2-step decline confirmation)

### API Endpoints Used
- `vendorApi.decide(token, item.id, decision)` → `POST /api/requests/:id/decision` (`'accepted' | 'declined'`)
- `vendorApi.messages(token, item.id)` → `GET /api/requests/:id/chat` (polled every `3000` ms while `hasChat`, guarded by `fetching` flag)
- `vendorApi.chat(token, item.id, draft)` → `POST /api/requests/:id/chat` (`maxLength={1000}`)
- `vendorApi.offer(token, item.id, pricePaise)` → `POST /api/requests/:id/offer`

### Permission & State Boundaries
- **Inbox List**: Shows all vendor-scoped `ServiceRequest` items with title, city, `dateLabel(eventDate)`, `guests`, optional `functionLabels[item.functionId]`, and `<Badge status={item.status} />`.
- **Pending Decision (`item.status === 'pending'`)**:
  - `Accept` immediately sends `'accepted'`.
  - `Decline` reveals confirmation prompt (`Confirm decline` / `Keep request`); declining locks out chat (`'declined'`).
- **Chat Gate (`hasChat = item.status === 'accepted' || item.status === 'booked'`)**:
  - Private chat panel and 3s polling are completely hidden/inactive for `'pending'` and `'declined'` requests.
- **Offer Gate (`item.status === 'accepted'`)**:
  - Offer panel is only rendered when `item.status === 'accepted'` (not `'pending'`, `'declined'`, or `'booked'`).
  - Displays current `item.offer` (`formatPrice(item.offer.pricePaise)` · `'agreed by customer'` or `'awaiting customer agreement'`).
  - Sending a new offer validates `parsePrice(price) !== null` and notes that fresh customer approval is required before checkout.
- **Simulated Payment**: Display-only `<Notice>` for `item.payment?.simulated`:
  - `status === 'paid'`: `'Simulated payment received: ' + formatPrice(item.payment.pricePaise) + ' · ' + item.payment.reference`
  - `status === 'failed'`: `"Customer's last test payment failed. This is not a confirmed booking."`
