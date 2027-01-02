# Arc Travel & Tours — 5 ad concepts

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

**On the creative:** "The Falls are a weekend away." · "Flights, transfers and your stay — one booking."

**Primary text (FB/IG):**
> The Falls are closer than you think. A weekend in Victoria Falls — flight from Harare, airport
> transfers, and a lodge on the river, sorted by one team. Tell us your dates and we'll build it.

**Headline:** Weekend at Victoria Falls
**CTA button:** Send message (WhatsApp 078 657 7594)

**Audience:** Harare & Bulawayo, 25–55, interests: travel, holidays, Victoria Falls, weekend trips.
**Note:** no price shown — the offer is "tell us your dates".

## Ad 2 — Visas

**On the creative:** "Visa paperwork, sorted."

**Primary text:**
> Applying for a UK, Schengen or US visa shouldn't be a guessing game. We check your documents,
> book the appointment and tell you exactly what to bring. UK · Schengen · USA · UAE · Canada · Australia —
> and 60+ more.

**Headline:** Visa paperwork, sorted.
**CTA button:** Send message
**Audience:** 22–55, Zimbabwe; interests: travel, study abroad, work abroad.
**Claims:** document review and appointment booking match the visa-assistance page. The country list
matches the visa directory (~63 seeded).

## Ad 3 — Car hire

**On the creative:** "Land. Drive. Go." · "Car hire from US$45/day."

**Primary text:**
> Land and drive yourself. Toyota Aqua and Honda Fit from US$45 a day, 4x4s from US$120 —
> 200–300 km a day included. Tell us your dates and we'll have it waiting.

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

**On the creative:** "One team. The whole trip." — Flights · Visas · Car hire · Stays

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
Each design is 1080×1920. Four have **2 pages**: page 1 is the uploaded square reference image,
page 2 is the editable Story layout. Victoria Falls is 1 page (Story layout only, reference removed).

| # | Design | Canva edit link | Design ID |
|---|---|---|---|
| 1 | Victoria Falls | https://www.canva.com/d/rhpPlxAmAaGA8UZ | DAHfe02FaOw |
| 2 | Visas | https://www.canva.com/d/fARjOobROnR9Fuv | DAHfexgah1U |
| 3 | Car hire | https://www.canva.com/d/bKKfy8EMW-jPqyf | DAHfe3uoIv4 |
| 4 | Flights | https://www.canva.com/d/EKm9kT05dExYgGu | DAHfe8mT718 |
| 5 | One team | https://www.canva.com/d/WF1AKNWc-nUumdg | DAHfe6FcExk |

### Canva folder structure

All Arc Travel Canva work is filed under **Arc Travel — Marketing**
([open folder](https://www.canva.com/folder/FAHffLLbWR0), id `FAHffLLbWR0`):

| Subfolder | Folder ID | Contents |
|---|---|---|
| 01 — Logo variants | `FAHffEhC3b8` | logo colour variants (see note below) |
| 02 — Ad pack — Stories 9x16 | `FAHffLSsYG8` | the 5 editable Story designs above |
| 03 — Ad pack — Square 1x1 | `FAHffFeNS-k` | the 5 square ad PNGs (see note below) |

**Exporting:** open a Story design in Canva → Share → Download → PNG gives 1080×1920
(verified from the folder: Victoria Falls exports as a 1080×1920, 1.47 MB PNG).
Canva offers PNG, JPG, PDF, PPTX, GIF and MP4 for these designs.

**Limitation found:** Canva's MCP/Connect API can move *designs* and *folders* between
folders (done for the Stories), but cannot move *image assets* — moving uploaded PNGs up
into a folder fails with "Not allowed to access this folder". So the logo variant PNGs and
the square ad PNGs stay in **Uploads** unless dragged into folders by hand in the Canva UI.
Future Canva designs I make will be moved into this structure after creation.

**Page count:** Victoria Falls Story is 1 page (Story layout only). The other four still
have 2 pages: page 1 = the uploaded square reference image, page 2 = the editable Story
layout — delete page 1 in Canva before posting, or export only page 2.
