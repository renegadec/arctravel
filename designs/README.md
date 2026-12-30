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

## Implemented in the app

The design now drives `src/app/staff/flight-pricing/page.tsx`:

- landing, phone layout with mobile menu, trust strip, route cards, FAQ and portal footer
- unified search bar with airport suggestions, a two-month date-range calendar,
  form → results view switching and validation
- passenger picker popover with adult/child/infant steppers, a 9-passenger cap
  and an explicit cabin choice (Economy by default, Business available)
- Best price / Fastest / Cheapest sorting
- leg-by-leg result cards with dates, route timelines, paired outbound + return
  legs and a "More details about the flight" panel
- round-trip two-step selection (outbound, then return), sticky selection sidebar,
  client-safe all-in total, copyable quote text and a branded shareable PDF
- "Share itinerary PDF" in the selection sidebar and mobile action bar; the
  A4 quote includes both legs, traveller details and the all-in fare, with a
  native share-sheet fallback to browser download
- the quote opens with a "Your trip" banner and a grey traveller/agency band
  showing the agency name and telephone only (no postal address)
- the required "Prepared for" client name personalises the traveller band and
  the copyable quote text before the quote can be copied, shared or downloaded
- markup bands are editable under **Dashboard → Pricing**; the portal reads the
  saved rules and never shows the base fare or markup percentage to clients
- detailed segment view and the existing booking-options lookups are retained
- route cards say "Search live fares" instead of the design's illustrative prices
- the flights subdomain hides the public site chrome through the
  `data-flight-portal` bootstrap in the root layout

In development the portal is also available directly at
`http://localhost:3000/staff/flight-pricing` (staff login required).

To check the production-style subdomain locally, map it to localhost in Chrome:

```bash
google-chrome --host-resolver-rules="MAP flights.arctravel.co.zw 127.0.0.1" \
  http://flights.arctravel.co.zw:3000/
```
