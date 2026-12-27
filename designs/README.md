# Flight search portal — Zoba design

Made in [Zoba](https://zoba.dev) (`zoba edit` / `zoba screenshot` / `zoba check`).

| Frame | Size | What it is |
|---|---|---|
| Flight search — desktop | 1440 × 1851 | Landing: gradient hero + search card, trust strip, popular routes, FAQ, footer |
| Flight search — phone | 402 × 1550 | Same page in one column |
| Flight results — desktop | 1440 × 652 | Results: search summary, sort chips, flight cards, selection + markup summary |

Preview PNGs are exported at 2× from the same frames.

## Design decisions

- **Layout follows kissandfly.com**: purple-to-indigo gradient hero with rounded bottom corners,
  centred headline, white rounded search card with trip tabs, trust strip, photo route cards, FAQ, footer.
- **Colour stays Arc Travel's**: navy `#002A62` → indigo `#3D2E9C` gradient, orange `#FF8912` search CTA
  (dark ink `#0B1B33` on the orange — white gave only 2.38 contrast; ink gives 7.25).
- **Type**: Poppins throughout, matching the brand's document system.
- **Route photos** come from the site's own `public/images/hero/` assets.
- **Placeholder data**: route prices, dates, the flight list and the "trust" copy are illustrative and
  were written for the design — replace with real data when building.

## Fixes Zoba's check caught

- To field overflow → merged Depart/Return into one "Dates" field (as kissandfly does)
- white-on-orange button contrast 2.3 → dark ink text
- `$accent-deep` link contrast → darkened to `#BA5C00`
- white route-code text over photos → added a gradient scrim
- Phone trust rows had zero width → set rows to `fill`
- Results summary card overflowed → widened to 360

`kissandfly-ref.zob` is a local-only import used as a visual reference (not committed).
