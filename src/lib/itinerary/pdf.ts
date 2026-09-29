// Server-side itinerary / e-ticket PDF renderer.
//
// Ported out of a throwaway script in `work/` (git-ignored, so it was at risk) into the app.
// Layout is measured, not fixed: every block's height is computed before drawing, so long
// notes can never overlap the block beneath them, and pagination never splits a flight row
// or runs into the footer.
import PDFDocument from "pdfkit";
import { writeFileSync } from "node:fs";
import path from "node:path";

export interface ItineraryPlace {
  city: string;
  code: string;
  airport: string;
}

export interface ItineraryFlight {
  airline: string;
  flight: string;
  cabin?: string;
  from: ItineraryPlace;
  to: ItineraryPlace;
  /** Local date string, e.g. "Thu 17 Sep 2026" — never a Date object. */
  date: string;
  /** Local time strings, e.g. "07:25". */
  dep: string;
  arr: string;
  checkIn?: string;
  checkInNote?: string;
}

export interface ItineraryGroup {
  heading?: string;
  flights?: ItineraryFlight[];
  note?: string;
  noteColor?: string;
}

export interface ItineraryInfoField {
  label: string;
  value: string;
}

export interface ItinerarySection {
  label?: string;
  title: string;
  info?: ItineraryInfoField[];
  groups?: ItineraryGroup[];
}

export interface ItinerarySpec {
  title?: string;
  subtitle?: string;
  passenger?: {
    heading?: string;
    name: string;
    fields?: ItineraryInfoField[];
    email?: string;
  };
  sections: ItinerarySection[];
  closingNote?: string;
  footer?: { title?: string; contact?: string };
}

const NAVY = "#002a62";
const ORANGE = "#ff8912";
const GRAY = "#6b7280";
const DARK = "#1f2937";
const LIGHT = "#f5f7fa";
const R = "Poppins";
const B = "Poppins-Bold";

// Brand assets are committed under public/brand (see public/brand/README.md).
const brandAsset = (...parts: string[]) => path.join(process.cwd(), "public", "brand", ...parts);

/**
 * Render an itinerary to a PDF buffer (what a route handler should stream back).
 */
export function renderItineraryPdfBuffer(spec: ItinerarySpec): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = buildDoc(spec);
      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);
      draw(doc, spec);
      doc.end();
    } catch (err) {
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}

/**
 * Render an itinerary straight to a file (dev tooling and staff downloads).
 */
export async function renderItineraryPdfToFile(spec: ItinerarySpec, outputPath: string): Promise<void> {
  const buffer = await renderItineraryPdfBuffer(spec);
  writeFileSync(outputPath, buffer);
}

function buildDoc(spec: ItinerarySpec): PDFKit.PDFDocument {
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 40, left: 50, right: 50, bottom: 0 },
    info: { Title: spec.title ?? "Travel Itinerary", Author: "Arc Travel & Tours" },
  });
  doc.registerFont(R, brandAsset("fonts", "Poppins-Regular.ttf"));
  doc.registerFont(B, brandAsset("fonts", "Poppins-Bold.ttf"));
  return doc;
}

function draw(doc: PDFKit.PDFDocument, spec: ItinerarySpec) {
  const W = doc.page.width - 100;
  const TOP = 62;
  const MAX_Y = doc.page.height - 72; // just clear of the 62px footer band

  const h = (text: string | undefined, font: string, size: number, width: number): number => {
    doc.font(font).fontSize(size);
    return doc.heightOfString(String(text ?? ""), { width });
  };
  const space = (y: number, needed: number): number => {
    if (y + needed > MAX_Y) {
      doc.addPage();
      return TOP;
    }
    return y;
  };

  // ── measures (no drawing) ──────────────────────────────
  const M = {
    sectionHeader: () => 48,
    subHeading: () => 18,
    note: (t: string) => h(t, R, 8.5, W) + 12,
    infoRow(pairs: ItineraryInfoField[]) {
      const colW = W / pairs.length;
      return (
        pairs.reduce(
          (m, p) => Math.max(m, h(p.label, R, 7.5, colW - 14) + 5 + h(p.value, R, 10.5, colW - 14)),
          0
        ) + 16
      );
    },
    flight(seg: ItineraryFlight) {
      const c1 = 148, c2 = 200, c3 = 127, gap = 7;
      const h1 = h(`${seg.airline} ${seg.flight}`, R, 11.5, c1) + gap + h(seg.cabin ?? "Economy", R, 8.5, c1);
      const h2 =
        h(`${seg.from.city} (${seg.from.code}) to ${seg.to.city} (${seg.to.code})`, R, 10, c2) +
        gap +
        h(`${seg.from.airport} to ${seg.to.airport}`, R, 8.5, c2);
      const h3 = h(seg.date, R, 10, c3) + gap + h(`${seg.dep} to ${seg.arr}`, R, 11, c3);
      const topH = Math.max(h1, h2, h3);
      const check = seg.checkIn
        ? `Arrive at the airport by ${seg.checkIn}${seg.checkInNote ? ` — ${seg.checkInNote}` : ""}`
        : null;
      const checkH = check ? gap + 6 + h(check, B, 8.5, W - 40) : 0;
      return 11 + topH + checkH + 11 + 11;
    },
  };

  // ── drawing ────────────────────────────────────────────
  const header = () => {
    doc.image(brandAsset("logo.png"), 50, 28, { width: 64 });
    doc.fillColor(NAVY).font(B).fontSize(20).text("Arc Travel & Tours", 128, 36, { width: 340 });
    doc
      .fillColor(ORANGE)
      .font(R)
      .fontSize(11)
      .text(spec.subtitle ?? "Combined Electronic Ticket & Itinerary", 128, 66, { width: 380 });
  };

  const drawSectionHeader = (label: string | undefined, title: string, y: number): number => {
    doc
      .fillColor(ORANGE)
      .font(B)
      .fontSize(8.5)
      .text(String(label ?? "").toUpperCase(), 50, y, { width: W, characterSpacing: 1 });
    doc.fillColor(NAVY).font(R).fontSize(15).text(title, 50, y + 16, { width: W });
    return y + M.sectionHeader();
  };

  const drawInfoRow = (y: number, pairs: ItineraryInfoField[]): number => {
    const colW = W / pairs.length;
    pairs.forEach((p, i) => {
      const x = 50 + i * colW;
      const lh = h(p.label, R, 7.5, colW - 14);
      doc.fillColor(GRAY).font(R).fontSize(7.5).text(p.label, x, y, { width: colW - 14 });
      doc.fillColor(DARK).font(R).fontSize(10.5).text(p.value, x, y + lh + 5, { width: colW - 14 });
    });
    return y + M.infoRow(pairs);
  };

  const drawFlight = (seg: ItineraryFlight, y: number): number => {
    const padTop = 11, gap = 7, padBottom = 11;
    const c1 = 148, c2 = 200, c3 = 127;
    const airlineText = `${seg.airline} ${seg.flight}`;
    const cabinText = seg.cabin ?? "Economy";
    const routeText = `${seg.from.city} (${seg.from.code}) to ${seg.to.city} (${seg.to.code})`;
    const airportText = `${seg.from.airport} to ${seg.to.airport}`;
    const timesText = `${seg.dep} to ${seg.arr}`;
    const h1 = h(airlineText, R, 11.5, c1) + gap + h(cabinText, R, 8.5, c1);
    const h2 = h(routeText, R, 10, c2) + gap + h(airportText, R, 8.5, c2);
    const h3 = h(seg.date, R, 10, c3) + gap + h(timesText, R, 11, c3);
    const topH = Math.max(h1, h2, h3);
    const checkText = seg.checkIn
      ? `Arrive at the airport by ${seg.checkIn}${seg.checkInNote ? ` — ${seg.checkInNote}` : ""}`
      : null;
    const checkH = checkText ? gap + 6 + h(checkText, B, 8.5, W - 40) : 0;
    const boxH = padTop + topH + checkH + padBottom;

    doc.rect(50, y, W, boxH).fill(LIGHT);
    doc.rect(50, y, 5, boxH).fill(ORANGE);
    doc.fillColor(NAVY).font(R).fontSize(11.5).text(airlineText, 68, y + padTop, { width: c1 });
    doc
      .fillColor(GRAY)
      .font(R)
      .fontSize(8.5)
      .text(cabinText, 68, y + padTop + h(airlineText, R, 11.5, c1) + gap, { width: c1 });
    doc.fillColor(DARK).font(R).fontSize(10).text(routeText, 218, y + padTop, { width: c2 });
    doc
      .fillColor(GRAY)
      .font(R)
      .fontSize(8.5)
      .text(airportText, 218, y + padTop + h(routeText, R, 10, c2) + gap, { width: c2 });
    doc.fillColor(DARK).font(R).fontSize(10).text(seg.date, 418, y + padTop, { width: c3, align: "right" });
    doc
      .fillColor(NAVY)
      .font(R)
      .fontSize(11)
      .text(timesText, 418, y + padTop + h(seg.date, R, 10, c3) + gap, { width: c3, align: "right" });
    if (checkText) {
      doc
        .fillColor(ORANGE)
        .font(B)
        .fontSize(8.5)
        .text(checkText, 68, y + padTop + topH + gap + 6, { width: W - 40 });
    }
    return y + boxH + 11;
  };

  const drawNote = (y: number, text: string, color: string = GRAY): number => {
    doc.fillColor(color).font(R).fontSize(8.5).text(text, 50, y, { width: W });
    return y + M.note(text);
  };

  const drawSubHeading = (y: number, text: string): number => {
    doc
      .fillColor(GRAY)
      .font(B)
      .fontSize(8.5)
      .text(String(text).toUpperCase(), 50, y, { width: W, characterSpacing: 1 });
    return y + M.subHeading();
  };

  // ── build ──────────────────────────────────────────────
  header();
  let y = 148;

  if (spec.passenger) {
    doc.fillColor(NAVY).font(R).fontSize(14).text(spec.passenger.heading ?? "Passenger", 50, y);
    const pairs: ItineraryInfoField[] = [
      { label: "PASSENGER", value: spec.passenger.name },
      ...(spec.passenger.fields ?? []),
    ];
    y = drawInfoRow(y + 20, pairs);
    if (spec.passenger.email) {
      doc.fillColor(GRAY).font(R).fontSize(7.5).text("EMAIL", 50, y, { width: W });
      doc.fillColor(DARK).font(R).fontSize(10.5).text(spec.passenger.email, 50, y + 12, { width: W });
      y += h(spec.passenger.email, R, 10.5, W) + 24;
    }
  }

  spec.sections.forEach((section, idx) => {
    const infoH = section.info?.length ? M.infoRow(section.info) : 0;
    const headH = M.sectionHeader() + infoH;
    if (idx > 0) {
      doc.addPage();
      y = TOP;
    }
    y = space(y + (idx === 0 ? 8 : 0), headH);
    y = drawSectionHeader(section.label ?? `Section ${idx + 1}`, section.title, y);
    if (infoH) y = drawInfoRow(y, section.info!);

    (section.groups ?? []).forEach((group) => {
      const flights = group.flights ?? [];
      const headingH = group.heading ? M.subHeading() : 0;
      // Keep the heading with its first flight; later flights may flow to the next page.
      y = space(y + 6, headingH + (flights.length ? M.flight(flights[0]) : 0));
      if (group.heading) y = drawSubHeading(y, group.heading);
      flights.forEach((seg, i) => {
        if (i > 0) y = space(y, M.flight(seg));
        y = drawFlight(seg, y);
      });
      if (group.note) {
        y = space(y, M.note(group.note));
        y = drawNote(y, group.note, group.noteColor ?? GRAY);
      }
      y += 8;
    });
  });

  if (spec.closingNote) {
    y = space(y + 8, M.note(spec.closingNote));
    y = drawNote(y, spec.closingNote, NAVY);
  }

  const footerY = doc.page.height - 62;
  doc.rect(0, footerY, doc.page.width, 62).fill(NAVY);
  doc
    .fillColor("white")
    .font(B)
    .fontSize(10)
    .text(spec.footer?.title ?? "Arc Travel & Tours", 50, footerY + 8, { width: W });
  doc
    .fillColor("white")
    .font(R)
    .fontSize(8.5)
    .text(
      spec.footer?.contact ?? "bookings@arctravel.co.zw  ·  +263 78 657 7594  ·  www.arctravel.co.zw",
      50,
      footerY + 24,
      { width: W }
    );
}
