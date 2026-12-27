# Brand assets (runtime)

Committed so server-side document generation works in production — the earlier copies lived in
`work/`, which is git-ignored (and would be missing on deploy).

| File | Purpose |
|---|---|
| `logo.png` | Rasterised from `../arctravel_logo.svg` — PDFKit cannot embed SVG |
| `fonts/Poppins-Regular.ttf`, `fonts/Poppins-Bold.ttf` | Embedded in generated PDFs |

Paths are deliberately **brand-neutral** (`public/brand/…`) so a rename doesn't require moving files.

Poppins is licensed under the SIL Open Font License 1.1 — redistribution inside this repo is permitted.
When the logo changes, re-rasterise from the new SVG:
`sips -s format png <new-logo>.svg --out public/brand/logo.png`
