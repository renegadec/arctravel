#!/usr/bin/env node
// Generate an itinerary PDF from a spec file.
//
//   node scripts/itinerary.ts work/ticket-specs/dangarembizi-hre-acc.json
//   node scripts/itinerary.ts <spec.json> <output.pdf>   # override the output path
//
// The spec format matches ItinerarySpec in src/lib/itinerary/pdf.ts.
import { readFileSync } from "node:fs";
import { renderItineraryPdfToFile, type ItinerarySpec } from "../src/lib/itinerary/pdf.ts";

const specPath = process.argv[2];
if (!specPath) {
  console.error("Usage: node scripts/itinerary.ts <spec.json> [output.pdf]");
  process.exit(1);
}

const spec = JSON.parse(readFileSync(specPath, "utf8")) as ItinerarySpec & { output?: string };
const output = process.argv[3] ?? spec.output;
if (!output) {
  console.error("No output path — pass one as the second argument or set \"output\" in the spec.");
  process.exit(1);
}

await renderItineraryPdfToFile(spec, output);
console.log("Wrote", output);
