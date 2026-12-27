# 360 Platform Roadmap

How the brand promise ("your whole trip in one place, confirmed fast, backed by real people") becomes product.
Sequenced Zimbabwe → South Africa → region.

## Where we are today

| Asset | State | Notes |
|---|---|---|
| Destinations | ✅ Live | Postgres-backed, admin CRUD, galleries, taglines |
| Car hire | ✅ Live | Real fleet photos, admin CRUD, per-car enquiries |
| Visas | ✅ Live | Country directory |
| Blog / content | ✅ Live | Markdown + DB |
| Staff dashboard | ✅ Live | Subdomain, auth, TTL cache, image uploads |
| Invoicing | ✅ Live | Zoho + Telegram invoice bot (MCP) |
| Flights | 🟡 Quoting only | SerpAPI search + tiered markup; no booking, no ancillaries |
| Itineraries / tickets | 🟡 Prototype | Spec-driven PDF generator in `work/`; not a product |
| Payments / deposits | ❌ | No online payment path |
| Experiences marketplace | ❌ | — |
| Stays / partner inventory | ❌ | — |
| Verified reviews | ❌ | — |
| Client accounts / PWA | ❌ | — |

**The gap:** we can *describe* and *quote*, but the customer can't *transact* end to end. Closing that is the 360 story.

---

## Phase 1 — Own the transaction (0–2 months)

**Goal:** every quote becomes a branded document plus a payable link, tracked in one place.

1. **Itinerary feature** (productise the generator)
   - `itineraries` + `itinerary_segments` tables; staff editor at `/staff/itineraries`
   - Public shareable link `/i/[token]` (print-friendly, `noindex`) + PDF export
   - Upload supplier PDFs → AI extraction → editable draft (reuses the invoice bot's extraction pattern)
   - Move fonts/logo assets out of git-ignored `work/` into the repo (blocker today)
2. **Quotes → deposits**
   - Quote records with status (`draft → sent → deposit paid → confirmed → travelled`)
   - Paynow (EcoCash/card) payment links; deposit + instalment option
   - Receipts and confirmations reuse the same PDF pipeline
3. **Delivery** — email (Zoho Mail SMTP) + WhatsApp/Telegram link

**Outcome:** staff produce itineraries in minutes, clients pay without a branch visit, and every trip has a record.
**Measure:** time-to-quote, % of quotes with a deposit paid.

## Phase 2 — Sell the destination, not just the ticket (2–5 months)

1. **Experiences marketplace** — start with one region and 2–3 verified community experiences (see the community
   tourism model: fair-split agreements, curation, coordinator per region)
2. **Stays** — partner lodges with an operator-facing availability/rates view (extends the existing admin patterns)
3. **Bundles** — packages combining experiences + stays + car hire/transfers, priced live

**Outcome:** margin moves from reselling (thin) to assembling (thicker), and supply exists that OTAs can't list.
**Measure:** packages sold, gross margin per package, community income distributed.

## Phase 3 — Trust & service at scale (5–8 months)

1. **Verified reviews** — only from completed bookings; feeds destination and experience pages
2. **WhatsApp-first service** — AI concierge handles quotes, status and documents; escalates to a human; the same
   brain as the invoice bot, pointed at customers
3. **Client accounts** — trip history, documents, rebooking; reduces repeat-sales friction

**Outcome:** repeat and referral revenue; support cost per booking falls.
**Measure:** repeat-booking rate, review volume, first-response time.

## Phase 4 — Platform (8–12 months)

- Mobile-first PWA; self-service booking with instant confirmation where supply allows
- Corporate/SME accounts (invoicing, reporting, traveller profiles)
- Analytics: conversion by product, margin by route, acquisition source
- Regional readiness: South Africa first (payments, supply, compliance)

---

## Dependencies, risks, honest constraints

| Risk | Why it matters | Mitigation |
|---|---|---|
| **Payments in Zimbabwe** | Stripe doesn't operate here; forex and card acceptance are the real blockers | Paynow/aggregator first; a regional entity if SA expansion needs it |
| **Instant confirmation** | The promise breaks if a "confirmed" booking isn't | Only label what the supplier confirms; automate confirmations where APIs exist |
| **Booking-depth vs complexity** | Full booking (ticketing/accreditation) is heavy | Phase 1 stays *documents + deposits*; booking comes via an aggregator later |
| **Supply quality** | One bad experience damages a trust-led brand | Curate narrowly, certify, review only verified bookings |
| **Serverless caching** | The in-process TTL cache is per-instance | Acceptable now; revisit if traffic grows |

## How the rebrand serves this

A platform name that isn't "tours" lets the product expand past package selling — the brand promise ("one place for
the whole trip") is what makes experiences, stays and visas feel like one product instead of a services list. The
rebrand is therefore a prerequisite for the roadmap, not a cosmetic change.
