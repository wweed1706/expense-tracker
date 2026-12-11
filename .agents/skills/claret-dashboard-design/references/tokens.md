# Claret Theme Tokens (`dashboard-v60`)

Reference Light and Dark CSS custom properties extracted from
`codexrui.com/components/dashboard-v60`.

## Core Light & Dark Tokens

| Token | Light Mode | Dark Mode |
| --- | --- | --- |
| `--brand` / `--accent` | `#8d1c3d` | `#b73154` |
| `--brand-light` / `--brand-deep` | `#c04765` / `#68102b` | `#de7089` / `#8d1c3d` |
| `--brand-soft` | `#f8dde4` | `#4e1726` |
| `--page` | `#b9a39b` | `#0a0407` |
| `--shell` | `rgba(255, 253, 254, 0.32)` | `rgba(24, 10, 15, 0.40)` |
| `--card` / `--card-solid` | `rgba(255, 255, 255, 0.47)` / `#fffafb` | `rgba(40, 19, 27, 0.48)` / `#231017` |
| `--card-bg` | `linear-gradient(155deg, rgba(255,255,255,0.70), rgba(255,255,255,0.42))` | `linear-gradient(155deg, rgba(74,36,48,0.50), rgba(28,12,18,0.46))` |
| `--soft` / `--soft-2` / `--soft-3` | `rgba(255,255,255,0.40)` / `0.58` / `0.76` | `rgba(255,255,255,0.07)` / `0.11` / `0.16` |
| `--line` / `--line-2` | `rgba(80, 18, 36, 0.10)` / `0.17` | `rgba(255, 255, 255, 0.09)` / `0.15` |
| `--edge-card` / `--shell-line` | `rgba(255, 255, 255, 0.62)` / `0.72` | `rgba(255, 255, 255, 0.14)` / `0.14` |
| `--ink` / `--ink-2` | `#1d1114` / `#3d2429` | `#f8eff1` / `#ddc8ce` |
| `--muted` / `--faint` | `#6d5a5e` / `#ac969c` | `#9b878d` / `#5d4a50` |
| `--solid` / `--on-solid` | `#2a1419` / `#fff6f8` | `#f8eff1` / `#1a0a10` |
| `--fx-dark` | `#2a1419` | `#2c141c` |
| `--dock-1` → `--dock-3` | `rgba(62,20,34,0.68)` → `rgba(22,5,12,0.80)` | `rgba(54,20,32,0.62)` → `rgba(14,3,8,0.78)` |

## Shadows

- **Light `--shadow-card`**:
  `inset 0 1px 0 rgba(255,255,255,0.85), inset 0 -30px 50px -50px rgba(255,255,255,0.7), 0 24px 48px -34px rgba(70,12,30,0.55)`
- **Dark `--shadow-card`**:
  `inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -30px 50px -50px rgba(255,255,255,0.09), 0 26px 52px -34px #000`

## Semantic Status & Chart Ramps

- **Status**: `--green: #1f9355`, `--red: #d8304a`, `--amber: #d79211`, `--blue: #3d6ff0`
- **Chart Series (Light)**: `#a32048`, `#2a6fd6`, `#10997a`, `#7047cf`, `#d79211`
- **Chart Series (Dark)**: `#d4486b`, `#4b85e8`, `#17a886`, `#9a79e6`, `#e0a52f`
- **Funnel Ramp (Light → Dark)**: `#efb6c3`, `#dd8197`, `#c4546f`, `#9f2f4d`, `#6b1130` (inverted luminance in Dark mode: `#71203a` → `#f2a0ad`)
