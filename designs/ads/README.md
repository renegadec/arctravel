# Arc Travel & Tours — 5 ad concepts

> **Post design workflow:** social posts are designed in Canva only. The Zoba files and
> exports in this folder are legacy references; do not use Zoba for new posts.

Written and designed Jan 2027. Frames live in `designs/ad-pack.zob` (Zoba), exported at 2160×2160
(2× the 1080×1080 design size) — usable for Instagram/Facebook feed, square, and as a source for Stories.

| # | File | Concept | Format |
|---|---|---|---|
| 1 | `ad-1-victoria-falls.png` | Destination — Victoria Falls weekend | photo-led, 1080×1080 |
| 2 | `ad-2-visas.png` | Visa services | typographic, cream |
| 3 | `ad-3-car-hire.png` | Car hire | product photo + price |
| 4 | `ad-4-flights.png` | Flights | gradient + routes |
| 5 | `ad-5-one-team.png` | Full-service ("360°") | navy + services grid |

---

## Ad 1 — Victoria Falls weekend

**On the creative:** "The Falls are a weekend away." · "Flights, transfers and your stay, one booking."

**Primary text (FB/IG):**
> The Falls are closer than you think. A weekend in Victoria Falls: flight from Harare, airport
> transfers, and a lodge on the river, sorted by one team. Tell us your dates and we'll build it.

**Headline:** Weekend at Victoria Falls
**CTA button:** Send message (WhatsApp 078 657 7594)

**Audience:** Harare & Bulawayo, 25–55, interests: travel, holidays, Victoria Falls, weekend trips.
**Note:** no price shown — the offer is "tell us your dates".

## Ad 2 — Visas

**On the creative:** "Visa paperwork, sorted."

**Primary text:**
> Applying for a UK, Schengen or US visa shouldn't be a guessing game. We check your documents,
> book the appointment and tell you exactly what to bring. UK · Schengen · USA · UAE · Canada · Australia,
> and 60+ more.

**Headline:** Visa paperwork, sorted.
**CTA button:** Send message
**Audience:** 22–55, Zimbabwe; interests: travel, study abroad, work abroad.
**Claims:** document review and appointment booking match the visa-assistance page. The country list
matches the visa directory (~63 seeded).

## Ad 3 — Car hire

**On the creative:** "Land. Drive. Go." · "Car hire from US$45/day."

**Primary text:**
> Land and drive yourself. Toyota Aqua and Honda Fit from US$45 a day, 4x4s from US$120,
> 200-300 km a day included. Tell us your dates and we'll have it waiting.

**Headline:** Car hire from US$45/day
**CTA button:** Send message
**Audience:** 25–55, Zimbabwe + inbound visitors, interests: road trips, travel.
**Claims:** prices and km allowances come from `src/lib/car-data.ts` (Aqua/Fit $45, 200 km/day;
Hilux/Fortuner from $120, 300 km/day). Vehicle pictured: Toyota Hilux D4D.

## Ad 4 — Flights

**On the creative:** "Where to next?"

**Primary text:**
> Harare to Johannesburg, Dubai, Cape Town, Nairobi, London… tell us where and when, and we'll
> find you the best live fare. One message is all it takes.

**Headline:** Where to next?
**CTA button:** Send message
**Audience:** 25–55, Zimbabwe, interests: travel, flights, business travel.
**Note:** no fares are shown — the promise is "we search live fares", which the pricing tool does.

## Ad 5 — One team (360°)

**On the creative:** "One team. The whole trip." · Flights · Visas · Car hire · Stays

**Primary text:**
> Flights, visas, car hire and stays. One team in Harare, one WhatsApp thread, the whole trip sorted.
> Tell us where you're going.

**Headline:** One team. The whole trip.
**CTA button:** Send message
**Audience:** 25–55, Zimbabwe; retargeting people who engaged with the other ads.

---

## Notes for running them

- All five point to **one destination**: a WhatsApp message / "Send message" lead — no landing page needed.
- Suggested test: same audience, one ad per ad set, small daily budget for 4–5 days, then put budget
  behind the best one. (Budget amounts depend on your account — start small.)
- The car-hire and visa ads carry hard facts (prices, countries); check them before launch in case
  prices or the visa list have changed.
- Photos are the site's own (`public/images/hero`, `public/images/cars`) — no stock/AI-generated imagery.
- The arrow "→" and the phone number are part of the design.

---

# Stories / Reels — 9:16 (1080×1920)

Vertical counterparts of all five ads, in `designs/ad-pack-stories.zob` →
exported to `designs/ads/stories/` (2160×3840 @2x).

| Story | File | Changes vs the square |
|---|---|---|
| 1 | `stories/story-1-victoria-falls.png` | full-bleed photo taller; top+bottom scrim; same copy |
| 2 | `stories/story-2-visas.png` | headline 108px; chips wrap; **3 steps** added: tell us where → we check documents → we book your appointment |
| 3 | `stories/story-3-car-hire.png` | photo 880px; **price tiles**: Hatchback US$45 · 4x4 US$120 · Minibus US$120 per day |
| 4 | `stories/story-4-flights.png` | headline 160px; routes stacked as rows with an arrow |
| 5 | `stories/story-5-one-team.png` | services become a 4-row list; sentence wraps |

Safe areas: 170px padding top and bottom to clear the Instagram / WhatsApp story UI.
Copy is the same as the square ads; the tiles reuse the same `car-data.ts` prices
(Minibus = Hiace US$120/day).

## Canva Story designs (editable, made in Canva)

Generated from the square ads via the Canva MCP (create-design, format Instagram Story).
Each Story is 1080×1920. All five carry the real Arc Travel logo in the header
(white knockout on Victoria Falls, full colour on Visas and Car hire, colour-on-dark on
Flights and One team) and the copy has no em dashes.

| # | Design | Design ID |
|---|---|---|
| 1 | Victoria Falls | `DAHfe02FaOw` |
| 2 | Visas | `DAHfexgah1U` |
| 3 | Car hire | `DAHfe3uoIv4` |
| 4 | Flights | `DAHfe8mT718` |
| 5 | One team | `DAHfe6FcExk` |

Design IDs are stable; short edit links Canva returns are regenerated on each read, so open
the design from the folder or search its title.

**Page count:** Victoria Falls and One team are 1 page (Story layout only). Visas, Car hire
and Flights still have 2 pages: page 1 = the old uploaded square reference image, page 2 =
the editable Story. When exporting those three, pick page 2.

### Canva folder structure

All Arc Travel Canva work is filed under **Arc Travel — Marketing**
([open folder](https://www.canva.com/folder/FAHffLLbWR0), id `FAHffLLbWR0`):

| Subfolder | Folder ID | Contents |
|---|---|---|
| 01 — Logo variants | `FAHffEhC3b8` | design **Arc Travel logo variants** (`DAHffG0TYEA`), 5 pages at 1080×1080 |
| 02 — Ad pack — Stories 9x16 | `FAHffLSsYG8` | the 5 editable Story designs above |
| 03 — Ad pack — Square 1x1 | `FAHffFeNS-k` | design **Arc Travel square ad pack** (`DAHffKuDBsQ`), 5 pages at 1080×1080 |

**Logo variants design** page order: 1 colour on light (white), 2 colour on dark (navy
`#002A62`), 3 mono white (dark `#0B1B33`), 4 mono navy (cream `#F7F3EA`), 5 mono black
(light grey `#F0F0F0`). The logo is centred on every page; export per page as PNG.

**Square ad pack** page order: 1 Victoria Falls, 2 Visas, 3 Car hire, 4 Flights, 5 One team.
Each page is a full-bleed copy of the latest square PNG (with the logo and without em dashes);
export individual pages as PNG or the set as PDF or PPTX.

**Why designs instead of loose images:** Canva's MCP/Connect API can move *designs* and
*folders* between folders but cannot move *image assets*: moving uploaded PNGs fails with
"Not allowed to access this folder". The source PNGs therefore stay in **Uploads**; these two
folder designs package them for export. Future Canva designs will be moved into this
structure after creation.

**Exports verified:** Canva offers PNG, JPG, PDF, PPTX, GIF and MP4 for the Story, square ad
pack and logo variants designs. The Victoria Falls Story exports as a 1080×1920 PNG.

**Housekeeping:** `DAHffMUXgG0` ("Blank white square template", 2 pages at 1080×1350) is an
unused AI template left over from making these boards. Canva's MCP has no delete call, so
delete it in Canva if you do not want it.

---

## Canva-only car hire poster (redesigned)

**Arc Travel car hire social poster** (`DAHffaHeWvY`) is the redesigned car hire square
poster, 1 page at 1080×1080, filed in **03 — Ad pack — Square 1x1**.

It was made entirely in Canva: generated with Canva's create-design from the car photo and
Arc Travel logo already in Canva, then edited in Canva. Every text line is a native editable
text layer (headline, subhead, tile labels, prices, "/ day", details line, button label,
website); the photo, logo, price cards, arrow and globe icons are replaceable Canva image
elements. No Zoba was used.

Layout: car photo hero across the top, "Land. Drive. Go." headline, orange "Car hire from
US$45/day." subhead, three price cards (Hatchback US$45 / day, 4x4 & SUV US$120 / day,
Minibus US$120 / day), a details line (Hatchbacks from US$45 · 4x4 from US$120 ·
200-300 km a day included.), orange "See the fleet" button and globe icon + arctravel.co.zw.
Copy has no em dashes.

Preview export: `designs/ads/canva-car-hire-poster.png` (Canva PNG export, 1080×1080).

The earlier five-page **Arc Travel square ad pack** (`DAHffKuDBsQ`) is still in the same
folder and still has the flat Zoba car hire page (page 3). The new poster supersedes it for
car hire; the other four pages are unchanged.

**Scratch designs from this task (not filed, safe to delete):** `DAHfffdajsc` (resized test
copy of the car hire Story), `DAHffWE6tSY` (2-page AI source for the poster) and `DAHffMUXgG0`
(blank template).
