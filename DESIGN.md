# Bilek Design System

## Color & Theming
All screens, modals, cards, and Kronik stories consume `useTheme().palette` from `src/contexts/ThemeContext.tsx`.

8 built-in horology palettes:
- `dark` (OLED Koyu): `#000000` background, `#121216` surface, `#e2bb68` accent
- `emerald` (Zümrüt): `#06110C` background, `#0A1711` / `#0E2118` surface, `#D4AF37` accent
- `midnight` (Gece Mavisi): `#060B16` background, `#0F182B` surface, `#60A5FA` accent
- `espresso` (Espresso): `#110B09` background, `#1E1411` surface, `#DFA28B` accent
- `ice` (Buz Mavisi): `#080F14` background, `#111C24` surface, `#7DD3FC` accent
- `tactical` (Taktik): `#0E100E` background, `#191C19` surface, `#F97316` accent
- `parchment` (Vintage Krem): `#F3EDE2` background, `#FFFDF8` surface, `#9A6324` accent (`mode: 'light'`)
- `light` (Açık): `#F5F5F7` background, `#FFFFFF` surface, `#B5892E` accent (`mode: 'light'`)

Text on accent buttons uses `palette.mode === 'dark' ? palette.black : palette.white`.

## Spacing & Radii (`src/constants/theme.ts`)
- `spacing`: `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 20`, `xxl: 24`, `xxxl: 32`
- `radii`: `sm: 10`, `md: 14`, `lg: 18`, `xl: 24`, `xxl: 28`, `pill: 999`

## Typography Rules
- **Locale-safe casing:** Never use `textTransform: 'uppercase'` in `StyleSheet` (Android's default uppercase transform breaks Turkish `i -> İ`). Use explicit localized strings instead.
- **Hierarchy:** Screen titles `28px / 700 / -0.6 tracking`, section titles `13–15px / 700`, card titles `15–16px / 700`, secondary metadata `11–13px`.

## Navigation & Patterns
- 4-tab bottom navigation (`Bugün`, `Koleksiyonum`, `İstatistikler`, `Ayarlar`) with horizontal swipe gestures (`SwipeableTabView`) and persistent top date bar.
- Wishlist lives inside `Koleksiyonum` via a 2-tab segmented toggle (`Koleksiyonum | İstek Listesi`) so the bottom bar stays focused.
- Progressive disclosure in Add/Edit modals: optional sections (Complications, Dial Color, Service Tracker, Purchase Info) collapse with summary indicators.
