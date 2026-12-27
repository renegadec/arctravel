# Brand System — Working Draft

**Status:** name pending decision (see [REBRAND.md](REBRAND.md) §6). Everything below is name-agnostic, so it can be
applied the moment a name is locked.

---

## 1. Brand architecture

| Element | Decision |
|---|---|
| Brand name | **[Kweza / Kwezara / Vayo — pending]** |
| Primary domain | **[kweza.africa / kwezara.com / vayo.africa — pending]** |
| Endline | "Travel, sorted." *(alternatives: "Southern Africa, sorted." · "One platform. Every journey.")* |
| Descriptor | "The Southern Africa travel platform" |
| Naming system | Product surfaces get plain-language names — **Stays, Experiences, Flights, Car hire, Visas** — no sub-brands |

## 2. Positioning

> For travellers in Southern Africa who need a whole trip arranged reliably — without visiting an office —
> **[Brand]** is a digital travel platform that books and manages every part of the journey in one place,
> unlike traditional agencies and global OTAs, because it combines local supply, instant confirmation and real
> human backup.

**Value pillars**
1. **One place for the whole trip** — flights, stays, transfers, experiences, visas, insurance
2. **Confirmed fast** — instant where the supplier allows it; a clear answer where it doesn't
3. **Real people when it matters** — a human on WhatsApp, not a ticket queue
4. **Local knowledge, regional reach** — Zimbabwe first, built to serve Southern Africa

## 3. Audiences (in expansion order)

| Segment | What they need from the brand |
|---|---|
| **Domestic & regional leisure** (Zimbabwe middle class) | Affordability, payment plans, weekend packages, zero hassle |
| **International inbound** (Vic Falls / safari) | Trust, visas, transfers, high-touch reassurance |
| **Diaspora** (UK / SA / US) | Reliability from afar, multi-city trips, event travel |
| **Corporate & SME** | Invoicing, account management, predictability |

## 4. Voice & tone

**Principles:** plain, warm, confident, specific. Halve the adjectives; double the specifics.

| ✅ Do | ❌ Don't |
|---|---|
| "Your visa, flights and airport transfer — sorted in one place." | "We are a bespoke travel house curating unparalleled journeys." |
| "We'll confirm your seat by 4pm today." | "We'll revert at the earliest convenience." |
| "That flight is full. Here are two alternatives." | "Unfortunately we are unable to assist with this request." |

**Microcopy rules:** verb first · sentence case · always state price, time and the next step · name the human when
escalating · never blame the supplier.

## 5. Visual direction

**Palette — recommended continuity (Option A):** keep the existing equity, brighten the system.

| Role | Colour | Note |
|---|---|---|
| Trust anchor | Deep navy `#002a62` | Already the brand colour; carries into invoices/PDFs |
| Action / energy | Orange `#ff8912` | Already the accent; used for CTAs and highlights |
| Surface | White + light grey `#f5f7fa` | Card backgrounds, document bodies |
| Support (new) | A bright accent for the platform feel (e.g. teal) | Adds the "app" energy a Klook-style brand needs |

**Typography:** keep **Poppins** (already embedded in generated PDFs) for brand and headings; use a neutral UI font
for dense interface text. Add a heavier display weight for headlines.

**Logo direction:** wordmark-first — it must scale to an app icon and a favicon. Must work in one colour, at 24px,
and inverted on navy. A standalone monogram is optional and derived from the wordmark, not drawn separately.

**Photography:** real people and real places, warm and unstaged — Zimbabwe and the region as they actually are.
No stock handshakes, no generic beach imagery.

**Iconography:** one family, 2px stroke, rounded joins.

## 6. Applications checklist

- **Website** — metadata template, JSON-LD, OG/Twitter images, favicon, footer, contact emails
- **Subdomains** — `dashboard.` (staff) and `flights.` (staff tool)
- **Documents** — itinerary/ticket PDFs (`work/generate-ticket.mjs` design) and Zoho invoices
- **Chat** — WhatsApp/Telegram bot name, greeting and tone
- **Social** — handles, bios, profile images
- **Email** — signatures, `info@` / `bookings@` addresses

## 7. The continuity decision

| Option | What it means | Cost |
|---|---|---|
| **A — Evolve (recommended)** | Keep navy/orange and Poppins; change the name, wordmark and voice | Cheapest, preserves recognition, documents/site stay coherent |
| **B — Full new identity** | New palette and type as well as the name | More distinctive, but site, PDFs, invoices and socials all get redone |

Recommendation: **Option A now, Option B after the 360 product work lands** — rebrand the *promise* first, then
refresh the look once the platform features (experiences, payments, reviews) exist to justify it.
