# Traps we've actually hit

Short list of failures that cost real time in this codebase. Each one has a
concrete symptom so it can be recognised quickly.

## 1. Server components can't call functions exported from a `"use client"` module
**Symptom:** a page renders fine except one route returns **500**, and the server log says
*"Attempted to call `<fn>()` from the server but `<fn>` is on the client."*

**Cause:** a server component imported a helper (e.g. `newItineraryState()`, `newExperienceState()`)
from a file marked `"use client"`. Only components can cross that boundary.

**Fix:** put form shapes, constants and factories in a plain module under `src/lib/...`
(`src/lib/itinerary/form-state.ts`, `src/lib/experiences/form-state.ts`) and import from there.
**Hit twice** — itineraries (round 6) and experiences (round 11).

## 2. Backticks inside SQL comments break the build
**Symptom:** Turbopack fails with `Expected a semicolon` pointing at a line inside the schema.

**Cause:** `SCHEMA_SQL` is a TypeScript template literal, so a backtick in a SQL comment ends the
string.

**Fix:** never use backticks in those comments (plain words read fine).

## 3. PDF libraries with workers must be external
**Symptom:** `Setting up fake worker failed: Cannot find module '.../chunks/pdf.worker.mjs'`.

**Cause:** `pdf-parse` → `pdfjs-dist` loads a worker file at runtime; bundling rewrites the path.

**Fix:** `serverExternalPackages: ["pdf-parse", "pdfjs-dist"]` in `next.config.ts`.

## 4. PDF text that overlaps
**Symptom:** a block is drawn on top of the text above it.

**Cause:** fixed vertical advances that assume single-line text — long notes wrap to 2–3 lines.

**Fix:** measure before drawing (`doc.heightOfString`) and paginate on measured heights.
See `src/lib/itinerary/pdf.ts`. Verify visually by rendering to PNG and inspecting.

## 5. Local `whois`/`dig` are not trustworthy for domain decisions
**Symptom:** the same domain reads "available" and "taken" on different runs.

**Cause:** the local `whois` client intermittently returns only the IANA delegation stub.

**Fix:** use RDAP (`rdap.verisign.com` for `.com`, `rdap.nic.africa` for `.africa`) or a registrar.
See `REBRAND.md` §5.

## 6. React SSR inserts comment separators between text nodes
**Symptom:** `grep "Harare (HRE) to"` fails against server-rendered HTML even though the page looks right.

**Cause:** adjacent expressions render as `Harare<!-- --> (<!-- -->HRE`.

**Fix:** grep the fragments separately, or check the rendered PDF/page visually. Not a product bug.
