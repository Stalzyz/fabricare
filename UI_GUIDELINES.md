# Fabricare Minimal UI & Responsive Design Guidelines

This document defines the canonical design tokens, layout primitives, and accessibility standards enforced across all Fabricare operational terminals, admin consoles, kiosks, and customer tracking pages.

---

## 1. Core Design Philosophy

1. **Flat Virtual Hierarchy**: Surfaces are distinguished by crisp `1px` borders and subtle tonal contrast (`colors.bg` → `colors.card` → `colors.cardSubtle`), never by `box-shadow` elevation, glow effects, or CSS gradients.
2. **Zero Emojis**: Operational interfaces use stroke-consistent monochrome/accent SVG icons from [`Icons.tsx`](src/components/ui/Icons.tsx) (`strokeWidth="1.75"`, `aria-hidden="true"`).
3. **Calm Operational Density**: Avoid rainbow icon boxes, duplicate shortcut badges, nested card borders ("border soup"), and `translateY` hover jumps. Let typographic weight, tabular numerals, and whitespace establish hierarchy.

---

## 2. Semantic Theme Tokens (`useTheme()`)

All components must read colors from [`ThemeContext.tsx`](src/lib/theme/ThemeContext.tsx) via `const { colors, isDarkMode } = useTheme()`.

| Token | Light Mode | Dark Mode | Purpose |
| :--- | :--- | :--- | :--- |
| `colors.bg` | `#F7F8F7` | `#0B100E` | Root page canvas |
| `colors.card` | `#FFFFFF` | `#121A17` | Primary card, drawer, and modal surface |
| `colors.cardSubtle` | `#F1F5F9` | `#17221E` | Recessed tiles, table headers, input backgrounds |
| `colors.border` | `#E2E8F0` | `#1E293B` | `1px` structural hairline divider |
| `colors.textPrimary` | `#0F172A` | `#F8FAFC` | Primary headings, data values, active labels |
| `colors.textSecondary` | `#475569` | `#CBD5E1` | Supporting copy and secondary table cells |
| `colors.textMuted` | `#64748B` | `#94A3B8` | WCAG AA compliant captions, hints, timestamps |
| `colors.accent` | `#173D32` | `#2DD4BF` | Primary brand actions & active states |
| `colors.accentBg` | `rgba(23,61,50,0.08)` | `rgba(45,212,191,0.12)` | Tonal active selection fill |

---

## 3. Geometry & Typography Scale

- **Font Family**: `'Poppins', -apple-system, BlinkMacSystemFont, sans-serif`
- **Line Height**: Unitless `1.5` on body copy (`1.25–1.35` on compact headings)
- **Corner Radius**:
  - `4px`: Compact status tags & inline code pills
  - `6px`: Buttons, form inputs, segmented controls
  - `8px`: `<CleanCard>`, modals, drawers, and table containers
- **Type Scale**:
  - **Page Heading (`h1`)**: `20px–22px`, weight `600`, `letter-spacing: -0.02em`
  - **Card / Section Title (`h2`, `h3`)**: `14px–16px`, weight `600`
  - **Operational Body / Table Cell**: `13px`, weight `400–500`
  - **Caption / Label**: `11px–12px`, weight `500–600`, `colors.textMuted`
  - **Currency / Counters / KPIs**: Always set `fontVariantNumeric: "tabular-nums"`

---

## 4. Component Primitives

### `<CleanCard>` (`src/components/ui/CleanCard.tsx`)
Use `<CleanCard>` for dashboard panels, metrics, pipeline stages, and detail cards:
```tsx
<CleanCard
  title="Factory Floor Pipeline"
  subtitle="Real-time garment distribution across 7 stages"
  badge="42 Active"
  action={<Link href="/factory">Open Floor</Link>}
>
  {/* Flat tonal children — avoid wrapping inner items in extra borders */}
</CleanCard>
```

### `<AppShell>` (`src/components/layout/AppShell.tsx`)
All operational routes (`/admin/*`, `/pos`, `/factory/*`, `/driver`, `/pickup-point`) must render inside `<AppShell>` to inherit:
- Collapsible desktop sidebar (`<nav aria-label="Primary">`) with `minWidth: 0` main flex containment
- Mobile slide-over drawer (`<nav aria-label="Mobile menu">`) and 5-slot bottom dock (`<nav aria-label="Mobile dock">`) below `768px`
- Global branch context & accessible `<button>` theme switcher

---

## 5. Mobile Responsiveness & Accessibility Checklist

- **Fluid Grids**: Declare `gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))"` so multi-column layouts stack cleanly on `375px` mobile screens without horizontal overflow.
- **Scrollable Data Tables**: Wrap every `<table>` in `<div className="fabricare-table-scroll" style={{ overflowX: "auto" }}>` and include `scope="col"` on every `<th>`.
- **Touch Target Floor**: Interactive controls on touch devices (`@media (pointer: coarse)`) enforce a `44px` minimum hit target (`min-block-size: 44px`).
- **Native Interactive Semantics**: Use `<button type="button">` with `aria-pressed` / `aria-expanded` where appropriate — never `<div onClick>` or `<div role="button">`.
- **Keyboard Focus & Zoom**: Global `:focus-visible` outlines (`2px solid var(--brand-accent)`) are enabled in [`globals.css`](src/app/globals.css), and viewport pinch-to-zoom / 200% text scaling remain unrestricted in [`layout.tsx`](src/app/layout.tsx).
- **Modal & Drawer Containment**: Overlays must specify `role="dialog" aria-modal="true"`, `overscrollBehavior: "contain"`, and `100dvh` / `90dvh` sizing to account for dynamic mobile browser toolbars.

