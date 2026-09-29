// Extract a draft itinerary from supplier ticket PDFs.
//
// Two steps: pull the text out of each PDF, then let the model structure it into
// the same sections/groups/flights shape the renderer and editor already use.
// The draft is returned for staff to review — nothing is persisted here.
import { PDFParse } from "pdf-parse";
import type { ItinerarySection } from "@/lib/itinerary/pdf";
import { sanitizeItinerary } from "@/lib/stores/itineraries";

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 12 * 1024 * 1024; // 12 MB per PDF
const MAX_TEXT_CHARS = 60_000;

export interface ExtractSource {
  filename: string;
  characters: number;
}

export interface ExtractResult {
  sections: ItinerarySection[];
  warnings: string[];
  sources: ExtractSource[];
}

export async function pdfToText(bytes: Uint8Array): Promise<string> {
  const parser = new PDFParse({ data: bytes });
  try {
    const result = await parser.getText();
    return (result.text ?? "").replace(/\u0000/g, "").trim();
  } finally {
    await parser.destroy().catch(() => {});
  }
}

const SYSTEM_PROMPT = `You convert airline ticket and booking-confirmation PDFs into structured itinerary JSON.

Rules:
- Only use information present in the text. Never invent flights, times, references or baggage.
- Normalise every date to "DD Mon YYYY" (e.g. "17 Sep 2026") and use that format everywhere. Do not add weekdays.
- Keep times EXACTLY as printed (local time). Never convert or shift them.
- Group flights by journey direction: "Outbound — <origin> to <destination>" and "Return — <destination> to <origin>".
  Within a section, use one group per consecutive leg (e.g. "Harare to Johannesburg").
- Each flight needs: airline, flight (number), cabin (e.g. "Economy · 6h 5m" when a duration is shown),
  from/to {city, code, airport} using the airport and terminal names printed, date, dep, arr.
- Add checkIn (departure minus 3 hours for international, minus 2 hours for regional/domestic) and the matching
  checkInNote ("3 hours before departure" / "2 hours before departure").
- Include BOTH the booking reference and the ticket / e-ticket number in the section's "info" fields when present
  (label them e.g. "BOOKING REFERENCE" and "TICKET NUMBER"). Never repeat them inside notes.
- Omit seat assignments entirely — "seat not assigned" is noise.
- State a baggage allowance once per booking, in the first group note covering those flights.
- Use the group "note" for connection details: terminal changes, self-transfer warnings, layovers, baggage.
- Omit any field you cannot determine rather than guessing.`;


const USER_SCHEMA = `Return ONLY JSON in this exact shape:
{
  "sections": [
    {
      "label": "Section 1",
      "title": "Outbound — Harare to Bangkok",
      "info": [{ "label": "BOOKING REFERENCE", "value": "ABC123" }],
      "groups": [
        {
          "heading": "Harare to Johannesburg",
          "note": "Connection or baggage notes…",
          "flights": [
            {
              "airline": "Emirates",
              "flight": "EK762",
              "cabin": "Economy · 8h 10m",
              "from": { "city": "Johannesburg", "code": "JNB", "airport": "O.R. Tambo · Terminal A" },
              "to": { "city": "Dubai", "code": "DXB", "airport": "Dubai International · Terminal 3" },
              "date": "Thu 17 Sep 2026",
              "dep": "13:30",
              "arr": "23:40",
              "checkIn": "10:30",
              "checkInNote": "3 hours before departure"
            }
          ]
        }
      ]
    }
  ]
}`;

interface DeepSeekResponse {
  choices?: { message?: { content?: string } }[];
}

async function structureWithModel(rawText: string): Promise<ItinerarySection[]> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error("DEEPSEEK_API_KEY is not configured.");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `${USER_SCHEMA}\n\n--- TICKET TEXT ---\n${rawText.slice(0, MAX_TEXT_CHARS)}` },
        ],
      }),
    });

    const data = (await res.json().catch(() => ({}))) as DeepSeekResponse;
    const content = data.choices?.[0]?.message?.content;
    if (!res.ok || !content) throw new Error("The assistant could not read these tickets.");

    const parsed = JSON.parse(content) as { sections?: unknown };
    // Reuse the store's sanitiser so extraction and manual entry share one shape.
    return sanitizeItinerary({ clientName: "extracted", sections: parsed.sections }).sections;
  } finally {
    clearTimeout(timeout);
  }
}

export async function extractItineraryFromPdfs(
  files: { filename: string; bytes: Uint8Array }[]
): Promise<ExtractResult> {
  const warnings: string[] = [];
  const sources: ExtractSource[] = [];
  const parts: string[] = [];

  for (const file of files) {
    try {
      const text = await pdfToText(file.bytes);
      sources.push({ filename: file.filename, characters: text.length });
      if (!text) {
        warnings.push(`${file.filename}: no text found — it may be a scanned image.`);
        continue;
      }
      parts.push(`=== ${file.filename} ===\n${text}`);
    } catch (err) {
      console.error("[itinerary extract] pdf read failed:", err);
      warnings.push(`${file.filename}: could not be read.`);
    }
  }

  if (!parts.length) {
    throw new Error("No readable text found in the uploaded files.");
  }

  const sections = await structureWithModel(parts.join("\n\n"));
  if (!sections.length) warnings.push("Nothing could be structured from these files.");

  return { sections, warnings, sources };
}
