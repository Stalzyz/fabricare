# Fabricare Design System & UI Strict Rules

These rules are mandatory across the entire Fabricare codebase for all current and future screens and components.

## 1. Zero Emojis Policy (STRICT)
- **NEVER** use Unicode emoji or dingbat glyphs (`🖨️`, `🏷️`, `📸`, `⚡`, `🔍`, `📊`, `⚠️`, `✓`, `✕`, `🚚`, `📦`, `🚛`, `📭`, `➔`, `🔢`, `✍️`, `📞`, `💳`, `🏠`, `🏭`, `🏪`, etc.) anywhere in UI headings, buttons, badges, tables, or alerts.
- **ALWAYS** import minimal stroke-based SVG icons from `@/components/ui/Icons`.
- Decorative icons inside `Icons.tsx` carry `aria-hidden="true" focusable="false"`. Standalone icon-only buttons must always provide an explicit `aria-label`.

## 2. Universal Theme & WCAG Contrast (STRICT)
- **ALWAYS** consume `useTheme()` from `@/lib/theme/ThemeContext` and respect `isDarkMode` and semantic `colors.*` tokens:
  - `colors.bg`: Root background (`#F7F8F7` light / `#0B100E` dark)
  - `colors.card`: Primary surface (`#FFFFFF` light / `#121A17` dark)
  - `colors.cardSubtle`: Tonal recessed surface (`#F1F5F9` light / `#17221E` dark)
  - `colors.border`: Structural hairline (`#E2E8F0` light / `#1E293B` dark)
  - `colors.textPrimary`: High-contrast copy (`#0F172A` light / `#F8FAFC` dark)
  - `colors.textSecondary`: Secondary labels (`#475569` light / `#CBD5E1` dark)
  - `colors.textMuted`: WCAG AA captions (`#64748B` light / `#94A3B8` dark)
  - `colors.accent`: Fabricare forest emerald (`#173D32` light / `#2DD4BF` dark)
  - `colors.accentBg`, `colors.success`, `colors.warning`, `colors.danger` and their subtle surfaces.

## 3. Minimal Flat Surface Hierarchy (Zero Gradients & Zero Drop-Shadows)
- **No Gradients**: Never apply `linear-gradient` or `radial-gradient` to UI surfaces, buttons, or cards.
- **No Drop-Shadows**: Avoid `box-shadow` elevation on cards, tabs, modals, and drawers. Separate surfaces strictly via `1px solid ${colors.border}` hairlines and tonal background shifts (`colors.bg` -> `colors.card` -> `colors.cardSubtle`).
- **Crisp Corner Radii**: Use `6px` for buttons, inputs, and badges; `8px` for cards, modals, and panels. Avoid over-rounded `16px–24px` containers.
- **`<CleanCard>` Standard**: Prefer `<CleanCard>` (`src/components/ui/CleanCard.tsx`) for dashboard and operational sections. Avoid "border soup" (nested bordered cards inside bordered cards) — use tonal tiles (`colors.cardSubtle` or `colors.accentBg`) inside a bordered parent card.
- **No Hover Jumps**: Do not apply `transform: translateY(...)` hover jumps on operational cards or buttons; use subtle `background-color` or `border-color` transitions (`150ms ease`).

## 4. Typography & Readability
- **Poppins Typeface**: Use `'Poppins', -apple-system, BlinkMacSystemFont, sans-serif` throughout with unitless `line-height: 1.5`.
- **Typographic Scale**:
  - Page title (`<h1>`): `20px–22px`, `fontWeight: 600`, `letterSpacing: "-0.02em"`
  - Section header (`<h2>`): `14px–16px`, `fontWeight: 600`
  - Body & table copy: `13px`, `fontWeight: 400–500`
  - Metadata / captions: `11px–12px`, `color: colors.textMuted`
  - Financial & numeric figures: `fontVariantNumeric: "tabular-nums"`
- **Headline & Copy Wrapping**: `text-wrap: balance` on headings/table headers and `text-wrap: pretty` on paragraphs (configured globally in `src/app/globals.css`).

## 5. Responsive Layout, Touch Targets & Accessibility
- **Persistent Sidebar Shell**: All admin and operational pages (`/admin`, `/pos`, `/factory`, `/driver`, `/pickup-point`, `/admin/finance`) must render inside `<AppShell>`.
- **Intrinsic Responsive Grids**: Use `repeat(auto-fit, minmax(min(100%, 240px), 1fr))` instead of rigid multi-column `1fr 1fr` or `repeat(4, 1fr)` tracks so mobile viewports (`375px`) never crush columns or overflow horizontally.
- **Table Containment**: Every `<table>` must sit inside an `overflow-x: auto` wrapper (`.fabricare-table-scroll`) with `overscroll-behavior-x: contain` and `<th scope="col">` headers.
- **Touch Targets & Zoom**: Coarse-pointer controls and mobile navigation targets must maintain `>= 44px` hit areas. Never disable pinch-zoom (`userScalable: false` / `maximumScale: 1` are prohibited).
- **Semantic Controls & Modals**: Always use native `<button type="button">` (never `<div role="button">` or `<div onClick>`). Drawers and modals must declare `role="dialog" aria-modal="true"` with `overscroll-behavior: contain` and `dvh` viewport units.
