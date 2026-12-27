# src/components/COMPONENTS.md — Shared UI Primitives & Gallery

Covers every exported component, Props interface, variant, default, and accessibility rule in `src/components/ui.tsx` and `src/components/Gallery.tsx`.

---

## 1. `src/components/ui.tsx`

### `Action`
- **Internal Type & Props**:
  ```ts
  type ActionTone = 'primary' | 'outline' | 'quiet';
  interface ActionProps {
    label: string;
    onPress: () => void;
    tone?: ActionTone;      // default: 'primary'
    disabled?: boolean;
    testID?: string;
    compact?: boolean;
  }
  ```
- **Behavior & Styling**:
  - `Pressable` with `accessibilityRole="button"`, `accessibilityLabel={label}`, `accessibilityState={{ disabled }}`.
  - Default minHeight `44`, padding `17 × 9`, radius `11`. `compact`: minHeight `40`, padding `12 × 6`.
  - Variants: `primary` (`burgundy` bg/border, `white` text), `outline` (`card` bg, `burgundy` border/text), `quiet` (`paper` bg, `border` border, `burgundy` text).
  - States: `pressed` (`opacity: 0.76`), `disabled` (`opacity: 0.5`, transform-free).

### `Card`
- **Props**: `React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>`
- **Styling**: `backgroundColor: color.card`, `borderRadius: 16`, `borderWidth: 1`, `borderColor: color.border`, `padding: 18`, `gap: 12`.

### `Copy`
- **Props**: `React.PropsWithChildren<{ tone?: 'normal' | 'quiet' | 'overline' | 'title' | 'headline'; style?: StyleProp<TextStyle> }>`
- **Defaults & Variants**:
  - Default `tone = 'normal'`: `text.body`, `fontSize: 14`, `lineHeight: 21`, `color: color.ink`.
  - `quiet`: `color: color.quiet`.
  - `overline`: `fontSize: 11`, `letterSpacing: 2`, `fontWeight: '800'`, `color: color.gold`, `lineHeight: 17`.
  - `title`: `text.serif`, `fontSize: 26`, `lineHeight: 31`, `color: color.plum`, `fontWeight: '600'`.
  - `headline`: `text.serif`, `fontSize: 40`, `lineHeight: 46`, `color: color.plum`, `fontWeight: '600'`.

### `Field`
- **Internal Props (`FieldProps`)**:
  ```ts
  interface FieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    multiline?: boolean;
    keyboardType?: KeyboardTypeOptions;
    maxLength?: number;
    disabled?: boolean;
    secure?: boolean;
    autoCapitalize?: 'none' | 'sentences';
    onSubmit?: () => void;
  }
  ```
- **Behavior**:
  - Tracks local `focused` boolean to switch border to `color.burgundy`.
  - Sets `accessibilityLabel={label}`, `editable={!disabled}`, `secureTextEntry={secure}`, `autoCorrect={autoCapitalize === "none" ? false : undefined}`, `placeholderTextColor={color.quiet}`.
  - `multiline` sets `minHeight: 86`, `textAlignVertical: 'top'`.

### `ChoicePicker`
- **Props**:
  ```ts
  {
    label: string;
    options: ChoiceOption[];
    value: string;
    onChange: (id: string) => void;
    placeholder?: string; // default: "Choose a category"
    disabled?: boolean;
  }
  ```
- **Behavior**:
  - Local `expanded` boolean (default `false`).
  - Toggle `Pressable` (`accessibilityRole="button"`, `accessibilityLabel={label}`, `accessibilityState={{ expanded, disabled }}`) displays selected label or placeholder plus `+` / `−`.
  - Expanded list renders each `ChoiceOption` (`id`, `label`, optional `detail`), highlights `value === option.id` with `color.rose`, calls `onChange(option.id)` and collapses.

### `ChoiceChips<T extends string>`
- **Props**:
  ```ts
  {
    label: string;
    options: ReadonlyArray<{ id: T; label: string }>;
    values: readonly T[];
    onChange: (next: T[]) => void;
    disabled?: boolean;
  }
  ```
- **Behavior**:
  - Renders wrapping pill chips (`borderRadius: 22`, `minHeight: 44`).
  - Each chip has `accessibilityRole="checkbox"`, `accessibilityLabel={caption}`, `accessibilityState={{ checked, disabled }}`, `aria-checked={checked}`.
  - Checked chips display `'✓  '` prefix and `color.rose` background; pressing toggles membership in `values`.

### `Badge`
- **Props**: `React.PropsWithChildren<{ status: Status | 'local' }>`
- **Variants**:
  - Positive (`status === 'approved' || 'accepted' || 'booked'`): `color.greenWash` bg, `color.green` text.
  - Negative (`status === 'rejected' || 'declined'`): `color.redWash` bg, `color.red` text.
  - Default (`pending`, `local`): `color.goldWash` bg, `color.gold` text.
  - Text defaults to `children ?? (status === 'local' ? 'Local test' : labelStatus(status))`.

### `Notice`
- **Props**: `{ message: string; failed?: boolean }`
- **Behavior**: `accessibilityRole={failed ? 'alert' : undefined}`, `accessibilityLiveRegion="polite"`. Background is `color.goldWash`, or `color.redWash` + `color.red` text when `failed` is true.

### `Reveal`
- **Props**: `React.PropsWithChildren`
- **Behavior**:
  - Starts `opacity = 1`, `offset = 0`.
  - Checks `prefers-reduced-motion: reduce` on web or `AccessibilityInfo.isReduceMotionEnabled()` on native; listens to `reduceMotionChanged`.
  - When motion is allowed, animates `opacity` from `0.46 -> 1` and `translateY` from `7 -> 0` over `180` ms (`useNativeDriver: Platform.OS !== 'web'`).

---

## 2. `src/components/Gallery.tsx`

### `Gallery`
- **Props**:
  ```ts
  {
    photos: string[];
    library?: string[];
    onChange?: (photos: string[]) => void;
    onUpload?: (files: string[]) => void;
    busy?: boolean;
  }
  ```
- **Modes**:
  - **Read-only (`onChange` omitted)**: Renders selected `photos` in `85 × 78` tiles (`borderRadius: 11`, `resizeMode="cover"`), with a `Cover` badge on `index === 0` and `accessibilityLabel={'Photo ' + (index + 1)}`.
  - **Editable (`onChange` provided)**:
    - Adds `×` remove button (`accessibilityLabel={'Remove photo ' + (index + 1)}`) on each selected photo tile.
    - Displays count helper: `"{photos.length} selected · At least 5 distinct photos required."`.
    - When `library && library.length >= 5`, renders `<Action label="Add five sample photos" tone="outline" />` which merges `library.slice(0, 5)` via `Set`, capped at `10` (`slice(0, 10)`).
    - When `onUpload && Platform.OS === 'web'`, renders `<Action label="Upload JPEG or PNG" tone="quiet" />` triggering `upload()`:
      - Accepts `image/jpeg,image/png`, filters `file.size <= 2_000_000` (2 MB), max `5` files per selection, reads via `FileReader.readAsDataURL`, forwards non-empty strings to `onUpload`.
    - When `library && library.length > 0`, renders `"Available local photos"` grid where each tile (`accessibilityLabel={'Select library photo ' + (index + 1)}`, `accessibilityState={{ selected: photos.includes(url) }}`) toggles inclusion in `photos` (max `10`).
