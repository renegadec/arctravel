#!/usr/bin/env node
// Rebrand sweep for Arc Travel & Tours -> <new brand>.
//
// Dry-run by default (prints exactly what would change, writes nothing):
//   node scripts/rebrand.mjs --brand "Kweza" --domain kweza.africa
// Apply:
//   node scripts/rebrand.mjs --brand "Kweza" --domain kweza.africa --write
// Verify afterwards (fails if old branding remains):
//   node scripts/rebrand.mjs --check
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, relative } from "node:path";

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const val = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };

const CHECK = flag("check");
const WRITE = flag("write");
const BRAND = val("brand", "");
const DOMAIN = val("domain", "");
const OLD_LEGAL = "Arc Travel & Tours";

if (!CHECK && (!BRAND || !DOMAIN)) {
  console.error('Usage: node scripts/rebrand.mjs --brand "New Name" --domain newdomain.tld [--write]');
  console.error('       node scripts/rebrand.mjs --check');
  process.exit(1);
}

const slugify = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
const SLUG = val("slug", slugify(BRAND));

const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "work", "dist", "build", ".turbo", "coverage"]);
const SKIP_FILES = new Set(["REBRAND.md", "scripts/rebrand.mjs", "package-lock.json"]);
const TEXT_EXT = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".md", ".mdx", ".css", ".scss",
  ".txt", ".xml", ".svg", ".yml", ".yaml", ".html", ".env", ".example", ".toml",
]);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (!SKIP_DIRS.has(entry)) walk(p, out);
    } else {
      const rel = relative(process.cwd(), p);
      if (SKIP_FILES.has(rel)) continue;
      if (TEXT_EXT.has(extname(entry)) || entry.startsWith(".env")) out.push(p);
    }
  }
  return out;
}

// Ordered: domain (and subdomains/emails) before the bare slug.
function rules() {
  return [
    [new RegExp(OLD_LEGAL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), BRAND, "legal name"],
    [/ArcTravel/g, BRAND, "ArcTravel"],
    [/ARCTRAVEL/g, SLUG.toUpperCase(), "ARCTRAVEL"],
    [/arctravel\.co\.zw/g, DOMAIN, "domain"],
    [/arctravel/g, SLUG, "slug"],
  ];
}

const files = walk(process.cwd());
const report = [];
let totalHits = 0;

for (const file of files) {
  let text;
  try { text = readFileSync(file, "utf8"); } catch { continue; }
  const hits = [];
  let next = text;
  if (CHECK) {
    for (const [re, , label] of rules()) {
      const m = next.match(re);
      if (m) hits.push(`${label} ×${m.length}`);
    }
  } else {
    for (const [re, to, label] of rules()) {
      const m = next.match(re);
      if (m) { hits.push(`${label} ×${m.length}`); totalHits += m.length; next = next.replace(re, to); }
    }
  }
  if (hits.length) report.push({ file: relative(process.cwd(), file), hits, next });
}

if (CHECK) {
  if (!report.length) { console.log("✓ No legacy branding found."); process.exit(0); }
  console.log(`✗ Legacy branding still present in ${report.length} file(s):`);
  for (const r of report) console.log(`   ${r.file}  (${r.hits.join(", ")})`);
  process.exit(1);
}

console.log(`Rebrand sweep: "${OLD_LEGAL}"/"arctravel" -> "${BRAND}"/${DOMAIN}${WRITE ? "" : "   [DRY RUN]"}\n`);
for (const r of report) console.log(`  ${r.file}\n      ${r.hits.join(", ")}`);
console.log(`\n${report.length} file(s), ${totalHits} replacement(s).`);

// Things the sweep touches that need a human decision, plus steps it cannot do.
const MANUAL = [
  ["staff-auth.ts / proxy.ts / api/staff/login", 'the fallback default password "arctravel2026" appears in THREE files and is renamed by this sweep — prefer removing the fallback entirely (safer) than renaming it.'],
  ["external", "Zoho MCP OAuth redirect URI must be updated in the Zoho console."],
  ["external", "Telegram webhook URL must be re-set (see INVOICE_BOT.md)."],
  ["external", "DNS + hosting domains, TLS, and email (info@ / bookings@)."],
  ["external", "Google Business profile, social handles, WhatsApp Business profile."],
  ["external", "Env vars: set ZOHO_MCP_CALLBACK_URL to the new domain."],
];
console.log("\n⚠ Manual review:");
for (const [where, what] of MANUAL) console.log(`   [${where}] ${what}`);

if (WRITE) {
  for (const r of report) writeFileSync(r.file, r.next);
  console.log("Written. Now run: node scripts/rebrand.mjs --check");
} else {
  console.log("Nothing written (dry run). Add --write to apply.");
}
