// Upload supplier ticket PDFs and get a draft itinerary back (not persisted).
import { NextRequest, NextResponse } from "next/server";
import { isStaffAuthed } from "@/lib/staff-auth";
import { MAX_FILES, MAX_FILE_BYTES, extractItineraryFromPdfs } from "@/lib/itinerary/extract";

export const runtime = "nodejs";
export const maxDuration = 60; // model call can take a while

export async function POST(req: NextRequest) {
  if (!isStaffAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Send the PDFs as multipart/form-data." }, { status: 400 });
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) {
    return NextResponse.json({ error: "Attach at least one PDF." }, { status: 400 });
  }
  if (files.length > MAX_FILES) {
    return NextResponse.json({ error: `Up to ${MAX_FILES} PDFs at a time.` }, { status: 400 });
  }

  const payload: { filename: string; bytes: Uint8Array }[] = [];
  for (const file of files) {
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: `${file.name} is larger than 12 MB.` }, { status: 400 });
    }
    payload.push({ filename: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
  }

  try {
    const result = await extractItineraryFromPdfs(payload);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[itinerary extract] failed:", err);
    const message = err instanceof Error ? err.message : "Extraction failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
