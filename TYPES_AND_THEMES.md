# TYPES_AND_THEMES.md — Types, Theme Tokens & Formats

Complete reference for all TypeScript types/interfaces (`src/models.ts` + re-exports from `vellure-backend/local-pilot/models.ts`), theme tokens (`src/theme.ts`), and currency/date formatting rules.

---

## 1. Local Types & Constants (`src/models.ts`)

### Local Types & Interfaces
- `Section`: `'listings' | 'inbox'`
- `ListingForm`:
  ```ts
  export interface ListingForm {
    title: string;
    description: string;
    city: string;
    categoryId: string;
    price: string; // INR text input before parsePrice()
    photos: string[];
    serviceType: ServiceType | '';
    functionIds: WeddingFunctionId[];
  }
  ```
- `Status`: `Listing['status'] | ServiceRequest['status']`
  (`'pending' | 'approved' | 'rejected' | 'accepted' | 'declined' | 'booked'`)
- `ChoiceOption`:
  ```ts
  export interface ChoiceOption {
    id: string;
    label: string;
    detail?: string;
  }
  ```

### Exported Label Maps & Picker Options (`src/models.ts`)
- `serviceLabels: Record<ServiceType, string>`:
  - `venue`: `'Venue'`
  - `catering`: `'Catering'`
  - `decor`: `'Decor'`
  - `photography`: `'Photography'`
  - `transport`: `'Transport'`
  - `mehndi`: `'Mehndi artist'`
  - `music`: `'Music'`
- `functionLabels: Record<WeddingFunctionId, string>`:
  - `mehndi`: `'Mehndi'`
  - `'ladies-sangeet'`: `'Ladies Sangeet'`
  - `wedding`: `'Wedding Ceremony'`
  - `reception`: `'Reception'`
  - `engagement`: `'Engagement'`
- `serviceOptions`: `{ id: ServiceType; label: string }[]` derived from `serviceLabels`.
- `functionOptions`: `{ id: WeddingFunctionId; label: string }[]` derived from `functionLabels`.
- Internal `titles: Record<Status, string>` used by `labelStatus(status)`:
  - `pending` → `'Pending'`
  - `approved` → `'Live'`
  - `rejected` → `'Rejected'`
  - `accepted` → `'Accepted'`
  - `declined` → `'Declined'`
  - `booked` → `'Booked'`
  *(Note: `Listings.tsx` overrides `'pending'` badge text to `'Under review'`.)*

### Feature-Local Types
- `src/features/Auth.tsx`:
  - `export type Entry = { kind: 'demo' } | { kind: 'login'; body: VendorCredentials } | { kind: 'register'; body: VendorRegistration }`
  - `interface AuthProps` (internal): `{ enter: (intent: Entry) => Promise<void>; busy: boolean; error: string; clearError: () => void }`
- `src/features/Listings.tsx`:
  - `interface ListingsProps` (internal): `{ token: string; categories: Category[]; listings: Listing[]; library: string[]; onSaved: () => void }`
- `src/features/Inbox.tsx`:
  - `interface InboxProps` (internal): `{ token: string; requests: ServiceRequest[]; onRefresh: () => void }`
- `src/components/ui.tsx`:
  - `type ActionTone = 'primary' | 'outline' | 'quiet'` (internal)
  - `interface ActionProps`, `interface FieldProps` (internal; see [src/components/COMPONENTS.md](./src/components/COMPONENTS.md))

---

## 2. Re-exported Backend Contracts (`vellure-backend/local-pilot/models.ts`)

`src/models.ts` re-exports these type-only definitions:
- **Unions**:
  - `ServiceType = 'venue' | 'catering' | 'decor' | 'photography' | 'transport' | 'mehndi' | 'music'`
  - `WeddingFunctionId = 'mehndi' | 'ladies-sangeet' | 'wedding' | 'reception' | 'engagement'`
  - `ApiResult<T> = ApiSuccess<T> | ApiFailure` (`{ data: T } | { error: string }`)
  - (From underlying backend models: `Role = 'customer' | 'vendor' | 'admin'`, `ParticipantRole = 'customer' | 'vendor'`, `ListingStatus = 'pending' | 'approved' | 'rejected'`, `RequestStatus = 'pending' | 'accepted' | 'declined' | 'booked'`)
- **Auth & Session**:
  - `VendorCredentials`: `{ email: string; password: string }`
  - `VendorRegistration extends VendorCredentials`: `{ email: string; password: string; displayName: string }`
  - `Session`: `{ role: Role; token: string; vendorId?: string; vendorName?: string }`
  - `VendorSession extends Session`: `{ role: 'vendor'; token: string; vendorId: string; vendorName: string }`
- **Catalogue**:
  - `Category`: `{ id: string; parentId: string | null; name: string; status: 'active' | 'coming-soon'; selectable: boolean }`
  - `ListingDraft`: `{ title: string; description: string; city: string; categoryId: string; pricePaise: number; photos: string[]; serviceType?: ServiceType; functionIds?: WeddingFunctionId[] }`
  - `Listing extends ListingDraft`: `{ ...ListingDraft; id: string; status: ListingStatus; vendorName: string; vendorId?: string; createdAt: string }`
- **Requests & Chat**:
  - `ServiceRequest`: `{ id: string; listing: Listing; eventDate: string; guests: number; note: string; weddingId?: string; functionId?: WeddingFunctionId; status: RequestStatus; listedPricePaise: number; offer: Offer | null; payment: Payment | null; createdAt: string }`
    - `Offer`: `{ pricePaise: number; status: 'proposed' | 'agreed'; revision?: number }`
    - `Payment`: `{ status: 'paid' | 'failed'; simulated: true; reference: string; pricePaise: number; createdAt: string }`
  - `ChatMessage`: `{ id: string; sender: ParticipantRole; text: string; createdAt: string }`

---

## 3. Theme Tokens (`src/theme.ts`)

### `color` (`as const`)
| Token | Hex | Usage |
| --- | --- | --- |
| `paper` | `#FBF7F2` | App canvas background, quiet button bg, customer chat bubble |
| `card` | `#FFFCF9` | Top header, navigation bar, cards, inputs/pickers, back button |
| `white` | `#FFFFFF` | TextInput background, primary button text, cover badge text |
| `burgundy` | `#5B263E` | Primary brand accent, primary button, active nav underline, focus border, prices, metrics |
| `ink` | `#311826` | Primary body copy |
| `plum` | `#52213C` | Serif headings (`title`, `headline`) |
| `quiet` | `#6F5661` | Secondary/muted copy, placeholders, inactive nav labels |
| `border` | `#E8DCCE` | Hairline borders (`1px`) on cards, inputs, rows, dividers |
| `gold` | `#916124` | Overline labels, default/pending badge text |
| `goldWash` | `#F5E8D3` | Default/pending/local badge & non-error Notice background |
| `rose` | `#F5E4E9` | Selected choice/chip, pressed request row, vendor chat bubble, image placeholder |
| `green` | `#385943` | Positive status text (`approved`, `accepted`, `booked`) |
| `greenWash` | `#E5F0E5` | Positive badge background |
| `red` | `#8B2638` | Error / negative status text (`rejected`, `declined`) |
| `redWash` | `#FAE6E9` | Negative badge & failed Notice background |
| `veil` | `#30172570` | Translucent dark overlay token |

*Note: `src/features/Auth.tsx` also uses two local colors on its burgundy hero card: `#F0D5A9` (gold overline) and `#FFF1F6` (hero copy), plus `#FFFFFF45` divider border.*

### `text`
- `serif`: `Platform.OS === 'ios' ? 'Georgia' : Platform.OS === 'web' ? 'Georgia, serif' : 'serif'`
- `body`: `Platform.OS === 'web' ? 'Segoe UI, system-ui, sans-serif' : undefined`

### `spacing` (`as const`)
- `xs`: `6`
- `sm`: `10`
- `md`: `16`
- `lg`: `24`
- `xl`: `36`

---

## 4. INR / Paise & Date Formats

- **Currency Storage**: Integer paise (`pricePaise: number`, `listedPricePaise: number`).
- **Parsing (`parsePrice`)**:
  - Strips whitespace/commas; requires `/^\d{1,8}(\.\d{1,2})?$/` (1 to 8 integer digits, optional `.` + 1–2 fractional digits).
  - Must produce a safe positive integer (`> 0`). Returns `null` on invalid/zero input.
- **Formatting (`formatPrice`)**:
  - `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', ... })`.
  - Omits decimals when `paise % 100 === 0` (`minimumFractionDigits: 0`), otherwise shows 2 decimals (`minimumFractionDigits: 2, maximumFractionDigits: 2`).
- **Date Formatting (`dateLabel`)**:
  - Date-only ISO strings (`length === 10`, e.g., `YYYY-MM-DD`) are normalized with `'T12:00:00'` to prevent UTC-to-local off-by-one shifts.
  - Formatted with `Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })`. Invalid dates return the original string verbatim.
