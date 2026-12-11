---
name: claret-dashboard-design
description: >-
  Use this skill when building, redesigning, or styling modern web dashboards
  (finance, SaaS, CRM, analytics) using the Claret frosted-glass bento design
  system inspired by codexrui.com/components/dashboard-v60, including
  synchronized Light/Dark CSS tokens, sticky icon dock, asymmetric bento grids,
  and editorial numeric typography.
---

# Claret Dashboard Design System (`dashboard-v60`)

Follow these layout, theming, and typography conventions when building a
Claret-inspired dashboard UI.

## 1. Synchronized Theme Architecture

- Define **semantic CSS custom properties** on `:root` (Light) and
  `[data-theme="dark"]` (or `.dark`) so every surface, border, text tier, and
  chart series switches in lockstep without hardcoded light/dark mismatches.
- Read [tokens.md](./references/tokens.md) for the exact Claret Light/Dark
  token palette, shadows, and chart color ramps.
- Use a single primary brand accent (`--brand`) for focal KPI cards, active
  dock indicators, primary CTAs, and main chart series; use semantic status
  tokens (`--green`, `--red`, `--amber`, `--blue`) with matching low-alpha pill
  backgrounds for deltas and badges.

## 2. Glassmorphism Without Jank

- Render a subtle atmospheric backdrop behind the app shell (soft gradient/glow
  or muted room backdrop).
- Apply `backdrop-filter: blur(18px) saturate(1.5)` **only** to:
  - The outer dashboard shell
  - The sticky left icon dock
  - Popovers, dropdowns, modals, and toasts (`blur(24px) saturate(1.5)`)
- Keep inner dashboard cards at **`backdrop-filter: none`**. Create depth with
  translucent card gradients (`--card-bg`), `1px solid var(--edge-card)`, and
  inset top specular highlights (`--shadow-card`).

## 3. Spatial & Bento Layout System

- **Outer Shell**: Rounded container (`40px` radius on desktop), 2-column grid
  (`68px minmax(0, 1fr)`), `clamp(18px, 2.2vw, 36px)` column gap.
- **Sticky Left Icon Dock (`68px`)**:
  - Floating pill container (`34px` radius), `position: sticky; top: 20px`.
  - `46px` circular icon buttons with a glowing active disc (`--dock-disc`).
  - Bottom utility group separated by a subtle top divider (command palette,
    Light/Dark theme toggle, profile/settings).
- **Topbar**: Left date + greeting, full pill search trigger (`⌘K`), right
  circular icon buttons (`44px`–`50px`, `border-radius: 50%`) and avatar.
- **Bento Content Grid**:
  - 12-column responsive grid (`gap: 18px`) mixing asymmetric spans (e.g.,
    `8 + 4`, `5 + 3 + 4`, `7 + 5`) and a 4- or 5-column KPI row.
  - Elevate **at most 1–2 focal cards** per section with a solid brand gradient
    or dark espresso surface (`--fx-dark`); keep surrounding cards translucent
    so hierarchy stays calm and readable.
- **Border Radius Hierarchy**:
  - Shell: `40px` | Cards: `30px` | Inner tiles/rows: `20px` | Table hover
    rows: `14px` | Pills/buttons/bars: `999px` | Icon buttons/avatars: `50%`.

## 4. Typography & Numeric Craft

- **Primary Sans**: `Outfit` (weights `300`, `400`, `500`, `600`, `700`), base
  `14px`, antialiased.
- **Display Accent Serif**: `Instrument Serif` (italic `400`) on `<em>` words
  inside hero and section titles.
- **Scale & Tracking**:
  - Hero / section headings: `clamp(28px, 2.6vw, 40px)`, weight `400`,
    `letter-spacing: -1px`.
  - Card titles: `19px`–`24px`, `letter-spacing: -0.4px`.
  - Big KPI values: `clamp(30px, 2.8vw, 44px)`, weight `400`,
    `letter-spacing: -1.2px`.
- **Numbers**: Always apply `font-variant-numeric: tabular-nums` to all KPIs,
  currency values, percentages, table columns, and chart axes.

## 5. Verification Checklist

1. Toggle Light and Dark mode and confirm every card, input, modal, border, and
   chart series uses synchronized tokens with readable contrast.
2. Verify responsive collapse on mobile (dock collapses into a drawer or bottom
   bar; 12-column bento stacks cleanly without horizontal overflow).
3. Run `npm run build` (or project build command) to ensure zero TypeScript/CSS
   errors.
