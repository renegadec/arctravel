# Rebrand Migration Runbook

Execution plan for the rename — prepared so the switch happens in one controlled session.
**Preconditions:** name locked · domain purchased · direction agreed in [BRAND.md](BRAND.md).

## 0. Variables (fill in once the name is locked)

| Thing | Current | New |
|---|---|---|
| Brand name | Arc Travel & Tours | __________ |
| Domain | `arctravel.co.zw` | __________ |
| Staff subdomains | `flights.` / `dashboard.arctravel.co.zw` | `flights.` / `dashboard.__________` |
| Emails | `info@` / `bookings@arctravel.co.zw` | __________ |
| Socials | IG `arc_travelco` · FB `arctravelandtourszw` · LI `arc-travel-and-tours` | __________ |
| GitHub repo | `renegadec/arctravel` | __________ |
| Zoho OAuth callback | `https://www.arctravel.co.zw/api/mcp/zoho/callback` | __________ |
| Telegram webhook | `https://www.arctravel.co.zw/api/telegram/webhook` | __________ |

## 1. Prep (before touching code)

- [ ] `git status` — start from a clean tree
- [ ] `git checkout -b feat/rebrand-<slug>`
- [ ] Purchase the domain (see [REBRAND.md](REBRAND.md) §5 for verified availability)
- [ ] Create the new email addresses and social handles (handles first — they can be squatted)

## 2. Sweep the code

```bash
# review (writes nothing)
node scripts/rebrand.mjs --brand "<New Name>" --domain <newdomain.tld>

# apply
node scripts/rebrand.mjs --brand "<New Name>" --domain <newdomain.tld> --write
```

Expect ~37 files / ~89 replacements. Review the report and the tool's **⚠ Manual review** block before writing.

## 3. Manual code decisions — do not skip

- [ ] **Fallback password appears in three files** — `src/lib/staff-auth.ts`, `src/proxy.ts` and
      `src/app/api/staff/login/route.ts` — all defaulting to `"arctravel2026"`. **Remove the fallback** rather than
      renaming it; production must set `STAFF_PASSWORD`.
- [ ] `src/proxy.ts` — confirm `FLIGHTS_HOST` / `DASHBOARD_HOST` now match the new domain
- [ ] `src/lib/constants.ts` — `SITE_URL`, `contactInfo.email`, and `socialLinks` (old handles will be wrong)
- [ ] `src/lib/zoho-mcp-auth.ts` + `src/app/api/mcp/zoho/callback/route.ts` — callback default is the new domain
- [ ] `src/app/layout.tsx` — contact email / JSON-LD
- [ ] Internal identifiers (`__arctravelCache`, `__arctravelPool`, MCP client name) are safely renamed — no action

## 4. Verify the code

```bash
node scripts/rebrand.mjs --check   # must print "✓ No legacy branding found." and exit 0
npm run lint && npm run build
```

## 5. Assets

- [ ] Favicon + app icons regenerated from the new wordmark
- [ ] OG/Twitter images regenerated (they carry the name)
- [ ] `public/` images that show the old logo (invoices, PDF headers, social cards)
- [ ] Documents: the itinerary/ticket PDF header (`work/generate-ticket.mjs`) and Zoho invoice branding

## 6. External systems (the code can't do these)

- [ ] **Zoho console** — update the MCP OAuth redirect URI to the new callback
- [ ] **Telegram** — re-set the webhook to the new URL (see [INVOICE_BOT.md](INVOICE_BOT.md))
- [ ] **Env vars** — set `ZOHO_MCP_CALLBACK_URL` to the new domain in the hosting environment
- [ ] **DNS** — apex, `www`, `dashboard`, `flights` records
- [ ] **Hosting** — add all four domains to the project; confirm TLS issues for each
- [ ] **GitHub** — rename the repo (GitHub preserves redirects) and update the local remote
- [ ] Google Business profile, WhatsApp Business profile, email signatures

## 7. Deploy & verify

- [ ] Deploy the branch; confirm the apex redirect to `www` (the old apex 308 behaviour must be re-created)
- [ ] Check each surface:

```bash
curl -sI https://<newdomain> | head -1              # apex reachable
curl -sI https://www.<newdomain> | head -1          # www
curl -sI https://dashboard.<newdomain> | head -1    # dashboard subdomain
curl -sI https://flights.<newdomain> | head -1      # flights subdomain
```

- [ ] Staff login works on the new domain (cookie is host-scoped — staff will need to log in again)
- [ ] Invoice bot: send a test instruction in Telegram and confirm a Zoho invoice is created
- [ ] Generate one itinerary PDF and confirm fonts/logo render
- [ ] Re-run `node scripts/rebrand.mjs --check`

## 8. Comms & rollback

- [ ] Announce to clients (email + socials); update email signatures and auto-replies
- [ ] Keep the old domain resolving for a transition period with a redirect
- **Rollback:** the migration is one commit — `git revert` restores the previous branding; revert DNS separately.

## Known traps (learned the hard way)

1. **Don't trust local `whois`/`dig`** for domain decisions — it gave contradictory answers during research.
   Use RDAP or a registrar.
2. **Staff sessions are host-scoped** — everyone re-logs in after the switch.
3. **The old apex 308-redirects to `www`** — reproduce this for the new domain or the Telegram webhook and OAuth
   callbacks will fail (this exact bug cost time before).
4. **`work/` is git-ignored** — fonts/logo used by the PDF generator live there, so the document feature needs its
   assets moved into the repo before it can run in production.
