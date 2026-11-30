# WarranTrack Design System

## Direction
A warm, playful editorial geometric interface following the **60-30-10 color rule**, pairing clean modern sans-serif typography with structured rounded cards, layered product previews, and lightweight SVG geometric accents.

## Color Palette (60-30-10 Rule)
- **60% Linen / Cream**
  - Page canvas: `#F3E5C6` (with subtle `.bg-linen-dots` dotted editorial grid)
  - Elevated card surface: `#FAF3E3`
  - Recessed / subtle fills: `#EFE2C8`, `#EADAB6`
  - Hairline borders: `#E0CFAF`, `#D6C39E`
- **30% Deep Navy**
  - Primary ink, display headings, high-contrast bands, footer, dark-mode cards: `#142344`
  - Secondary body ink: `#36486B`, `#4D5F82`
  - Dark mode canvas: `#0D182E` / `#0B152B`
- **10% Amber**
  - Primary CTA pills, active nav underlines, highlight blocks, focus rings, badges: `#FFB020` (hover `#EDA012`)
  - Button ink on amber: `#142344`

## Typography
- **Display & Headings (`--font-display`)**: `Plus Jakarta Sans` (weights `700`–`800`, tight tracking `-0.03em`, tight line height `1.06`–`1.15`).
- **Body & UI (`--font-sans`)**: `DM Sans` (weights `400`–`700`, clean legibility).
- **Eyebrows**: Uppercase, tracked (`0.12em`–`0.16em`), prefixed by a solid `#142344` or `#FFB020` circular dot.

## Components & Motifs
- **Primary CTAs**: Full-pill Amber (`#FFB020`) buttons with Navy (`#142344`) bold text and gentle hover lift.
- **Cards**: `rounded-3xl` or `rounded-[2rem]` elevated `#FAF3E3` containers with `1px solid #E0CFAF` borders and soft navy-tinted shadows.
- **Geometric Accents**: Pure CSS/SVG circles, semicircles, rounded pills, `+` crosses, and dotted grids kept strictly decorative (`pointer-events-none`, clipped inside `overflow-hidden`).
- **Motion**: Subtle float (`7s`–`9s`) and reveal-up transitions, disabled under `prefers-reduced-motion: reduce`.
