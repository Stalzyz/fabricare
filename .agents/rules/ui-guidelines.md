# Fabricare Design System & UI Strict Rules

These rules are mandatory across the entire Fabricare codebase for all current and future creations.

## 1. Zero Emojis Policy (STRICT)
- **NEVER** use Unicode emoji characters (`🖨️`, `🏷️`, `📸`, `⚡`, `🔍`, `📊`, `⚠️`, `✓`, `✕`, `🚚`, `📦`, `🚛`, `📭`, `➔`, `🔢`, `✍️`, `📞`, `💳`, `🏠`, `🏭`, `🏪`, etc.) anywhere in the UI, templates, buttons, badges, tables, or alerts.
- **ALWAYS** use minimal, stroke-based SVG icons from `@/components/ui/Icons`.
- If an icon is missing in `Icons`, add a clean SVG definition with `strokeWidth="1.75"`, `strokeLinecap="round"`, `strokeLinejoin="round"` to `src/components/ui/Icons.tsx`.

## 2. Global Light / Dark Theme Consistency (STRICT)
- **NEVER** hardcode static background/foreground colors (e.g. static `#ffffff` or `#0f172a` for primary surfaces) or local dark-mode toggles.
- **ALWAYS** consume `useTheme()` from `@/lib/theme/ThemeContext`.
- Use the standard semantic theme color tokens provided by `colors`:
  - `colors.bg`: Root background (`#f8fafc` / `#090d16`)
  - `colors.card`: Elevated card background (`#ffffff` / `#0f172a`)
  - `colors.cardSubtle`: Subtle surface / hover card (`#f1f5f9` / `#162032`)
  - `colors.border`: Border dividers (`#e2e8f0` / `#1e293b`)
  - `colors.textPrimary`: Main readable text (`#0f172a` / `#f8fafc`)
  - `colors.textSecondary`: Secondary descriptive labels (`#475569` / `#94a3b8`)
  - `colors.textMuted`: Subtle hints and captions (`#64748b` / `#64748b`)
  - `colors.accent`: Primary brand color (`#0284c7` / `#38bdf8`)
  - `colors.accentBg`: Soft accent background (`#e0f2fe` / `#0369a133`)
  - `colors.danger`, `colors.success`, `colors.warning` and their subtle backgrounds.

## 3. Persistent Sidebar Navigation
- All operational and admin interfaces must be wrapped with `<AppShell>` (`src/components/layout/AppShell.tsx`).
- `<AppShell>` provides persistent, collapsible left navigation, quick operational access (POS, Factory Floor, Logistics, Finance, Kiosks), and a top status bar with branch switching and the global Theme Switcher.

## 4. Typography & Styling
- **Typeface**: Poppins font family across all components (`fontFamily: "var(--font-poppins), 'Poppins', sans-serif"`).
- **Gradients**: Avoid gratuitous CSS gradients (`linear-gradient`, `radial-gradient`). Stick to clean, modern, flat design surfaces with subtle borders and shadows.
- **Micro-interactions**: Subtle hover state background color shifts, smooth transitions (`150ms-200ms ease`), and high contrast accessibility.
