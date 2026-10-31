# Fabricare Operational Workspace Rules

## UI & Design System Standards (STRICT)
1. **Zero Emojis**: Never use emoji glyphs in UI buttons, tags, headings, or status badges. Always import and use minimal SVG icons from `@/components/ui/Icons`.
2. **Universal Theme**: Every UI page and component must use `useTheme()` from `@/lib/theme/ThemeContext` and respect `isDarkMode` and `colors.*` tokens.
3. **No Gradients**: Avoid gradients. Maintain clean, crisp, flat surfaces with high legibility.
4. **Poppins Typeface**: Use Poppins font throughout.
5. **Sidebar Shell**: Admin and operational pages (`/admin`, `/pos`, `/factory`, `/driver`, `/admin/finance`) must be presented inside `<AppShell>`.
