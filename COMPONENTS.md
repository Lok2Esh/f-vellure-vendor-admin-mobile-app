# Vendor mobile app
Use the main Expo entry under app/. Vendors manage their own profiles, listings, images, and service requests. The local pilot models define ownership and approval states. Reuse existing gallery upload and inbox controls. Don't allow vendor actions to approve or publish another account's content. When presenting an image, preserve meaningful alt text and the original portfolio aspect ratio. Use shared design rules in ../DESIGN_SYSTEM.md. Keep mobile vendor UI unchanged unless explicitly requested or a reproducible blocker requires a fix.

---

## Certified Component Registry

For full prop tables, variants, defaults, internal state, and styling details, see the folder-level documentation:
- [src/SRC.md](./src/SRC.md) — Root shell (`App.tsx`), HTTP client (`api.ts`), models/formatters (`models.ts`), theme (`theme.ts`)
- [src/components/COMPONENTS.md](./src/components/COMPONENTS.md) — Reusable UI primitives (`ui.tsx`) and photo gallery (`Gallery.tsx`)
- [src/features/FEATURES.md](./src/features/FEATURES.md) — Feature screens (`Auth.tsx`, `Inbox.tsx`, `Listings.tsx`)
- [FUNCTIONS.md](./FUNCTIONS.md) — Complete function & API reference
- [TYPES_AND_THEMES.md](./TYPES_AND_THEMES.md) — Types, interfaces, theme tokens, formatting rules
- [scripts/SCRIPTS.md](./scripts/SCRIPTS.md) — Browser smoke & visual acceptance checks

### 1. Root Shell (`src/App.tsx`)
| Export | Role | Notes |
| --- | --- | --- |
| `App` (default export) | Partner Studio shell, session/token holder, navigation bar (`Listings` / `Requests`), workspace metrics (`Live`, `In review`, `New requests`), and 3s inbox polling | Breakpoint `wide = width >= 800`. |

### 2. Shared UI Primitives (`src/components/ui.tsx`)
| Export | Props / Signature | Variants / Defaults |
| --- | --- | --- |
| `Action` | `{ label, onPress, tone?, disabled?, testID?, compact? }` | `tone`: `'primary'` (default), `'outline'`, `'quiet'`. Min height `44` (`40` if `compact`). |
| `Card` | `React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>` | Warm card surface (`color.card`, `1px` border `color.border`, radius `16`, padding `18`). |
| `Copy` | `React.PropsWithChildren<{ tone?: 'normal' \| 'quiet' \| 'overline' \| 'title' \| 'headline'; style? }>` | Default `tone = 'normal'`. Serif for `title`/`headline`, sans body for others. |
| `Field` | `{ label, value, onChange, placeholder?, multiline?, keyboardType?, maxLength?, disabled?, secure?, autoCapitalize?, onSubmit? }` | Focus border highlights in `color.burgundy`; disables `autoCorrect` when `autoCapitalize === "none"`. |
| `ChoicePicker` | `{ label, options, value, onChange, placeholder?, disabled? }` | Default `placeholder = "Choose a category"`. Expandable dropdown list (`+` / `−`). |
| `ChoiceChips<T>` | `{ label, options, values, onChange, disabled? }` | Accessible multi-select checkbox chips (`aria-checked`, `✓  ` prefix when selected). |
| `Badge` | `React.PropsWithChildren<{ status: Status \| 'local' }>` | Positive (`approved`, `accepted`, `booked`) green; negative (`rejected`, `declined`) red; others goldWash; `'local'` defaults to `'Local test'`. |
| `Notice` | `{ message: string; failed?: boolean }` | `accessibilityRole="alert"` when `failed`, `accessibilityLiveRegion="polite"`. |
| `Reveal` | `React.PropsWithChildren` | 180 ms fade/slide entrance; automatically skipped when `prefers-reduced-motion: reduce` (web) or `AccessibilityInfo.isReduceMotionEnabled()` (native). |

### 3. Media & Gallery (`src/components/Gallery.tsx`)
| Export | Props | Modes & Behavior |
| --- | --- | --- |
| `Gallery` | `{ photos, library?, onChange?, onUpload?, busy? }` | **Read-only mode** (when `onChange` omitted): displays photo grid with `Cover` badge on index `0`. **Edit mode** (when `onChange` provided): remove buttons (`×`), count hint (`At least 5 distinct photos required`), `Add five sample photos` (if `library.length >= 5`), web-only `Upload JPEG or PNG` (`<= 2 MB`, max 5 per pick), and selectable library grid (capped at `10` total photos). |

### 4. Feature Screens (`src/features/`)
| Export | File | Props | Sub-components (internal) |
| --- | --- | --- | --- |
| `AuthScreen` | `src/features/Auth.tsx` | `{ enter, busy, error, clearError }` | None (`Entry` type exported). Supports Sign in, Create vendor account, and Legacy demo. |
| `ListingsScreen` | `src/features/Listings.tsx` | `{ token, categories, listings, library, onSaved }` | None. Toggles between 2-column (desktop `>= 800`) / 1-column catalogue list and `Add a service` editor (maxWidth `760`). |
| `InboxScreen` | `src/features/Inbox.tsx` | `{ token, requests, onRefresh }` | `RequestDetails` (internal): request metadata, Accept/Decline + confirm, simulated payment notice, 3s-polled private chat (`accepted`/`booked`), and offer panel (`accepted`, wide layout `>= 870` shows 2:1 side-by-side chat/offer). |
