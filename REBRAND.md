# Rebrand — Working Brief

**Status:** naming open (decision needed) · **Scope:** name → brand system → technical migration → 360 platform
**Sequence:** Zimbabwe → South Africa → rest of Southern Africa

---

## 1. Objective

Rebrand from a traditional agency identity into a **digital-first, 360° travel platform** for Southern Africa
(Klook-style): online convenience, high reliability, and no dependence on a physical office.

## 2. Positioning

> **Southern Africa's digital travel platform — your whole trip in one place, confirmed fast, backed by real people.**

**Tagline options:** "Every trip, sorted." · "Southern Africa, sorted." · "One platform. Every journey." · "Book it. Sorted."

The wedge is **reliability**, not price: digital convenience in a market where nobody else is reliably digital.

## 3. What "360" means (platform pillars)

| Pillar | Status |
|---|---|
| Destinations / inspiration content | ✅ live |
| Car hire | ✅ live |
| Visas & documentation | ✅ live |
| Flights | 🟡 quoting tool only (no booking) |
| Itineraries / tickets | 🟡 generator exists in `work/`, not yet a product |
| Invoicing | ✅ Zoho + Telegram invoice bot |
| Experiences & activities marketplace | ❌ missing |
| Stays (partner lodges) | ❌ missing |
| Insurance | ❌ missing |
| Payments / instalments | ❌ missing (Paynow/EcoCash path unexplored) |
| Verified reviews / trust layer | ❌ missing |
| Mobile-first client experience (PWA/app) | ❌ missing |
| Partner (supplier) portal | ❌ missing |

Cross-cutting: instant confirmation, WhatsApp-first service, verified reviews, mobile-first.

---

## 4. Naming criteria

1. **5–7 letters**, easy to say and spell across Zimbabwean *and* South African accents
2. **Ownable** — invented or adapted beats dictionary (dictionary names invite trademark fights)
3. **Verb-able** — "book it on X" should sound natural
4. **Not literally travel/safari/tours** — leave room to stretch beyond travel later
5. **Regionally portable** — must not lock the brand to one country or language

---

## 5. Domain availability — verified data

**Method:** authoritative registry data — **RDAP** (`.com` via `rdap.verisign.com`, `.africa` via `rdap.nic.africa`),
plus DNS-over-HTTPS (Cloudflare) for `.co.zw`, which publishes no RDAP.

> ⚠️ **Do not use local `whois`/`dig` for domain decisions.** Both proved unreliable on the dev machine: `whois`
> intermittently returned only the IANA delegation stub (which made registered and free domains look identical), and
> a DNS probe reported an unregistered domain as resolving on one run and not the next. Decisions must rest on RDAP
> or a registrar.

### `.com` — AVAILABLE (RDAP verified)

| One-word (coined) | Compound |
|---|---|
| **`kwezara.com`** · `kwezio.com` · `kwezah.com` · `kwezaco.com` | `getkweza.com` · `kwezago.com` · **`kweza360.com`** |
| `kwezly.com` · `rwendly.com` · `rwendoh.com` · `rwendoco.com` | **`rwendo360.com`** · `rwendotravel.com` · `vayo360.com` |

### `.com` — registered (RDAP verified)

`kweza` · `rwendo` · `vayo` · `famba` · `uhambo`

*(An earlier `whois` sweep also flagged these as taken — indicative only, not authoritative: nyota, loeto, ulendo,
zuri, lumo, kova, travio, voyra, roamly, tripora, pambili, tsamaya, nathi, rwendi, vayoo, safiria, nyotah, vayora,
lumora, voyara, vayoh.)*

### `.africa` — RDAP verified

| AVAILABLE | registered |
|---|---|
| **`kweza.africa`** · **`vayo.africa`** | `rwendo.africa` · `famba.africa` · `uhambo.africa` |

### `.co.zw` — no RDAP; DNS-based (indicative — confirm with a registrar)

| likely free (no DNS record) | registered |
|---|---|
| `kweza.co.zw` · `rwendo.co.zw` · `vayo.co.zw` | `famba.co.zw` |

---

## 6. Shortlist & recommendation

| Name | Meaning / rationale | Domain route |
|---|---|---|
| **Kweza** | Shona: *to rise, lift up* — aspirational, short, warm | `kweza360.com` · `getkweza.com` · `kweza.co.zw` (TBC) |
| **Kwezara** | Coined from Kweza — exact-match domain available today | `kwezara.com` ✅ |
| **Rwendo** | Shona: *journey* — elegant, pairs with "360" | `rwendo360.com` · `rwendly.com` · `rwendo.co.zw` (TBC) |
| **Vayo** | Nguni *vaya*: go — verb-able, scales into SA | `vayo360.com` · `vayo.co.zw` (TBC) |
| **Uhambo** | Nguni: *journey* — recognised in Zim (Ndebele) + SA | registrar check |

**Recommendation (now backed by authoritative registry data)**

1. **Preferred — brand `Kweza` on `kweza.africa`.** The `.africa` domain is RDAP-available and is the best possible
   fit for the stated ambition (a Southern Africa platform, Zimbabwe first). Add `kweza360.com` or `getkweza.com`
   for `.com` credibility, and `kweza.co.zw` (probably free — confirm with a registrar) for local trust.
2. **Alternative — brand `Vayo` on `vayo.africa`** (also RDAP-available) if South African scaling outweighs a
   Zimbabwean-rooted identity; `vayo360.com` is free too.
3. **If an exact-match, one-word `.com` is essential — brand `Kwezara`** on `kwezara.com` (free).
   Note `rwendo.africa` and `uhambo.africa` are already registered, so those names lack a clean `.africa`.

**Conflict check (desk research — not legal clearance)**

| Name | What surfaced | Read |
|---|---|---|
| **Kweza** | A **Kweza Technologies** exists in company databases ([Crustdata](https://profiles.crustdata.com/company/kweza), [CB Insights](https://www.cbinsights.com/company/kweza)); **Kwezi Safaris** is an East African safari operator (similar sound, different spelling) | Not a clean slate — consistent with `kweza.com` being registered. Needs formal clearance |
| **Vayo** | **VAYA TRAVEL SRL** exists in Romania ([termene.ro](https://termene.ro/firma/30576626-VAYA-TRAVEL-SRL)); "Voyo" is another brand | Travel-sector reuse of Vaya/Vayo exists internationally |
| **Kwezara** | No conflicts surfaced | Fully coined → lowest conflict risk, and the `.com` is free |

*Desk research only — not trademark clearance. Before committing, check the Zimbabwe IP office / ARIPO register and
South Africa's CIPC, and confirm social handles.*

> Naming note: Shona-rooted names (Kweza, Rwendo) build a Zimbabwean identity; Nguni-rooted (Vayo, Uhambo)
> travel better into South Africa. That trade-off is a business decision, not a technical one.

---

## 7. Migration inventory

Counts from `grep` across the repo (excluding `node_modules`, `.next`, `work`):

| String | Files |
|---|---|
| "Arc Travel & Tours" | 23 |
| "ArcTravel" | 19 |
| "arctravel" | 19 |

| Area | Files | | Doc | Hits |
|---|---|---|---|---|
| `src/app` | 13 | | `PLAN.md` (stale "ArcTravel") | 8 |
| `src/components` | 8 | | `INVOICE_BOT.md` | 4 |
| `src/lib` | 8 | | `photos-needed.md` | 1 |
| `src/content` | 3 | | `public/images/README.md` (stale) | 1 |
| `public` | 1 | | `package.json` name | `"arctravel"` |

**Migration-critical code**

- `src/proxy.ts` — `FLIGHTS_HOST`, `DASHBOARD_HOST` constants
- `src/lib/constants.ts` — `SITE_URL`, contact email
- `src/app/layout.tsx` — contact email / JSON-LD
- `src/app/api/mcp/zoho/callback/route.ts` + `src/lib/zoho-mcp-auth.ts` — default callback `https://www.arctravel.co.zw`

**External systems to update**

- DNS + hosting domains (and TLS)
- **Zoho MCP OAuth redirect URI** (registered on Zoho's side)
- **Telegram webhook URL** (set via API; documented in `INVOICE_BOT.md`)
- Email addresses (`info@`, `bookings@`)
- Google Business profile, social handles, WhatsApp Business profile
- Env vars (most values unaffected; **`ZOHO_MCP_CALLBACK_URL` must change**): `DATABASE_URL`, `DEEPSEEK_API_KEY`,
  `SERPAPI_API_KEY`, `STAFF_PASSWORD`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `ZOHO_CLIENT_ID`,
  `ZOHO_CLIENT_SECRET`, `ZOHO_INVOICE_ORG_ID`, `ZOHO_MCP_URL`, `ZOHO_REFRESH_TOKEN`

---

## 8. Plan

**Week 1**
- [x] Domain availability sweep — done via RDAP + DoH (see §5)
- [ ] D1–2 Lock name: decision below → registrar confirmation (`.co.zw`) → social handles → trademark sanity check (Zimbabwe IP / ARIPO)
- [ ] D3–5 Brand system: logo, palette, typography, voice, positioning copy, taglines

**Week 2**
- [ ] D6–10 Technical migration: domain + DNS, subdomains (`dashboard.`, `flights.`), metadata/copy sweep, sitemap, OG/social images
- [ ] D11–14 Launch: email, socials, client comms

**Then:** 360 product roadmap — experiences marketplace, instant-confirm inventory, payments/instalments, verified reviews

---

## 9. Open decisions

1. **Name lane** — Shona-rooted (Kweza/Rwendo) vs SA-scalable (Vayo/Uhambo) vs exact-match coined (Kwezara)
2. **Domain strategy** — brand + compound `.com`, exact-match coined `.com`, or `.co.zw` as primary
3. **Registrar verification** of `.co.zw` / `.africa` candidates
4. **Brand continuity** — keep the current navy/orange equity or break to a new palette
