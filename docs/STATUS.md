# Status — Rebrand & 360 Platform

**Branch:** `feat/admin-dashboard` · **Build:** passing · **Lint:** clean (1 pre-existing warning)

## The objective

Rebrand Arc Travel & Tours into a digital-first, 360° travel platform for Southern Africa
(Klook-style, Zimbabwe → South Africa → region): lock a name and brand system, migrate the
website/subdomains/metadata/assets, and evolve the product into an online-first 360 solution.

## Where it stands

| Part | State | Notes |
|---|---|---|
| **1. Lock name + brand system** | 🚫 **Blocked** | Needs a business decision only the owner can make |
| **2. Migrate site, subdomains, metadata, assets** | 🚫 **Not started** | Depends on (1) — but **fully prepared and rehearsed** |
| **3. Evolve product into a 360 platform** | ✅ **Delivered** | Five shipped increments, each verified end to end |

---

## Part 1 — the decision

Three candidates, with **RDAP-verified** domain data ([REBRAND.md](REBRAND.md) §5):

| Name | Domain situation | Note |
|---|---|---|
| **Kweza** (Shona: *to rise*) | `kweza.africa` **free** · `kweza360.com` free | A **Kweza Technologies** already exists → needs trademark clearance |
| **Kwezara** (coined) | `kwezara.com` **free** | No conflicts surfaced — the cleanest option |
| **Vayo** (Nguni: *go*) | `vayo.africa` **free** | `VAYA TRAVEL` exists in Romania |

**What I cannot do:** choose the name, purchase the domain, or clear trademarks. Those are owner
actions with legal and financial consequences.

**What happens the moment the name is chosen:**

```bash
node scripts/rebrand.mjs --brand "<Name>" --domain <domain>          # dry run, review the report
node scripts/rebrand.mjs --brand "<Name>" --domain <domain> --write  # apply
node scripts/rebrand.mjs --check                                     # must print "✓ No legacy branding found."
npm run build && npm run lint
```

Then follow [docs/MIGRATION.md](docs/MIGRATION.md) for the parts code can't do: DNS, hosting domains,
the **Zoho OAuth redirect URI**, the **Telegram webhook**, `ZOHO_MCP_CALLBACK_URL`, social handles,
and re-creating the apex→www redirect.

**Today the tool reports 42 files still carrying legacy branding** — expected, because the migration
has deliberately not been run.

Also ready: [BRAND.md](BRAND.md) (positioning, voice, visual direction, continuity recommendation —
evolve rather than replace) and a name-conflict desk study.

---

## Part 3 — what was built

Five increments, each verified against the running app and database:

| # | Increment | Evidence |
|---|---|---|
| 1 | **Itinerary engine** — renderer moved from a throwaway script into the app; measured-height layout; schema | Reproduced an existing customer ticket **identically** |
| 2 | **Staff UI** — list, nested editor (sections/groups/flights), nav | All pages 200; create/edit/delete round-trip |
| 3 | **AI extraction** — upload supplier PDFs → structured draft | **6/6 flights** from three real tickets, correct dates, times, check-in times |
| 4 | **Client share page + deposits + receipts** — `/i/[token]`, deposit requests with references, auto-confirm on payment, branded receipt | draft → deposit `TRV-GP5WJ5` → **confirmed** → receipt 200 (USD 275.50) |
| 5 | **Experiences marketplace** — community tourism (host community, published community share, capacity caps) | create → public listing → detail → staff edit → delete, all 200 |

The manual loop this replaced: *client sends ticket PDFs → agent rebuilds a combined document by hand*.
It is now: *upload → AI draft → review → PDF + client link → deposit → confirmed + receipt*.

[docs/360-ROADMAP.md](docs/360-ROADMAP.md) holds the next phases (stays, verified reviews,
WhatsApp-first service, PWA).

---

## Recommended next steps

1. **Decide the name** (the single blocker), then clear the trademark
2. Purchase the domain and secure social handles
3. Run the sweep on a branch; work through the MIGRATION.md checklist; deploy and verify
4. Product: add a **Paynow adapter** behind the existing `provider`/`provider_ref` seam so deposits
   settle automatically, then run the experiences pilot in one region

## Traps worth remembering

[docs/GOTCHAS.md](docs/GOTCHAS.md) — six failures that cost real time here, with symptoms and fixes
(including the client-module trap that broke two `/new` pages, and why local `whois` can't be trusted
for domain decisions).
