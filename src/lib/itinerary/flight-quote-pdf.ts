// Client-ready flight itinerary and quote, rendered server-side with PDFKit.
//
// Deliberately separate from the long-form itinerary renderer: a quote is a
// short sales document with a prominent all-in fare, so it has its own
// compact layout while sharing the same brand fonts, logo and colour system.
import PDFDocument from "pdfkit";
import path from "node:path";
import type {
  FlightQuoteLayover,
  FlightQuoteLeg,
  FlightQuotePayload,
  FlightQuoteSegment,
} from "@/lib/flight-quote";

const BRAND = "Arc Travel & Tours";
const NAVY = "#002a62";
const ORANGE = "#ff8912";
const INK = "#12233d";
const MUTED = "#5d7089";
const LIGHT = "#f4f7fb";
const LINE = "#dfe7f1";
const WHITE = "#ffffff";

const R = "Poppins";
const B = "Poppins-Bold";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const X = 42;
const W = PAGE_W - X * 2;
const FOOTER_H = 50;
const FOOTER_Y = PAGE_H - FOOTER_H;
const CONTENT_BOTTOM = FOOTER_Y - 22;
const FIRST_CONTENT_TOP = 100;
const NEXT_CONTENT_TOP = 63;
const SECTION_GAP = 12;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const brandAsset = (...parts: string[]) =>
  path.join(process.cwd(), "public", "brand", ...parts);

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function dateParts(value: string): DateParts | null {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function weekday(value: string): string {
  const parts = dateParts(value);
  if (!parts) return "";
  return WEEKDAYS[
    new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
  ];
}

/** e.g. "Wed 6 Jan 2027". */
function formatDate(value: string): string {
  const parts = dateParts(value);
  if (!parts) return value;
  return `${weekday(value)} ${parts.day} ${MONTHS[parts.month - 1]} ${parts.year}`;
}

/** e.g. "6 Jan 2027", used in the compact summary strip. */
function formatShortDate(value: string): string {
  const parts = dateParts(value);
  if (!parts) return value;
  return `${parts.day} ${MONTHS[parts.month - 1]} ${parts.year}`;
}

function splitDateTime(value: string): { date: string; time: string } {
  const match =
    /^(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return { date: "", time: value.trim() };
  return {
    date: `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`,
    time: `${match[4].padStart(2, "0")}:${match[5]}`,
  };
}

function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function travellersLabel(payload: FlightQuotePayload): string {
  const { adults, children, infants } = payload.passengers;
  return [
    `${adults} adult${adults === 1 ? "" : "s"}`,
    ...(children > 0
      ? [`${children} child${children === 1 ? "" : "ren"}`]
      : []),
    ...(infants > 0
      ? [`${infants} infant${infants === 1 ? "" : "s"}`]
      : []),
  ].join(", ");
}

function travellersCount(payload: FlightQuotePayload): number {
  const { adults, children, infants } = payload.passengers;
  return adults + children + infants;
}

function formatQuotedDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Harare",
  }).format(date);
}

/**
 * Render a client-ready flight itinerary and all-in quote. The fare passed
 * here must already have the saved markup applied by the server route.
 */
export function renderFlightQuotePdf(
  payload: FlightQuotePayload,
  finalTotal: number,
  quotedOn: Date = new Date()
): Promise<Buffer> {
  if (!Number.isFinite(finalTotal) || finalTotal < 0) {
    return Promise.reject(new Error("The final fare is invalid."));
  }

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 0, left: 0, right: 0, bottom: 0 },
        bufferPages: true,
        info: {
          Title: `Flight itinerary — ${payload.departureCode.toUpperCase()} to ${payload.arrivalCode.toUpperCase()}`,
          Author: BRAND,
          Subject: "Flight itinerary and quotation",
        },
      });
      doc.registerFont(R, brandAsset("fonts", "Poppins-Regular.ttf"));
      doc.registerFont(B, brandAsset("fonts", "Poppins-Bold.ttf"));

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      drawFlightQuotePdf(doc, payload, finalTotal, quotedOn);
      doc.end();
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

function drawFlightQuotePdf(
  doc: PDFKit.PDFDocument,
  payload: FlightQuotePayload,
  finalTotal: number,
  quotedOn: Date
) {
  const quotedLabel = formatQuotedDate(quotedOn);

  const h = (
    text: string,
    font: string,
    size: number,
    width: number
  ): number => {
    doc.font(font).fontSize(size);
    return doc.heightOfString(text, { width });
  };
  const w = (text: string, font: string, size: number): number => {
    doc.font(font).fontSize(size);
    return doc.widthOfString(text);
  };
  const fitText = (
    text: string,
    font: string,
    size: number,
    maxWidth: number
  ): string => {
    if (w(text, font, size) <= maxWidth) return text;
    let trimmed = text;
    while (trimmed.length > 1 && w(`${trimmed}...`, font, size) > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed.trimEnd()}...`;
  };

  const drawFirstPageHeader = () => {
    // The square logo has generous transparent top/bottom padding. Scaling it
    // beyond the crop and placing it slightly above the page keeps the visible
    // wordmark aligned with the document label on the right.
    doc.image(brandAsset("logo.png"), 33, -17, { width: 130 });
    doc
      .fillColor(ORANGE)
      .font(B)
      .fontSize(8)
      .text("FLIGHT ITINERARY", X, 28, {
        width: W,
        align: "right",
        characterSpacing: 1,
      });
    doc
      .fillColor(MUTED)
      .font(R)
      .fontSize(8.4)
      .text("Live fare quotation", X, 45, { width: W, align: "right" });

    doc
      .moveTo(X, 82)
      .lineTo(X + W, 82)
      .lineWidth(0.7)
      .strokeColor(LINE)
      .stroke();
    doc.rect(0, 0, PAGE_W, 3).fill(ORANGE);
  };

  const drawRunningHeader = () => {
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(8.5)
      .text(BRAND, X, 27, { width: W * 0.6, characterSpacing: 0.2 });
    doc
      .fillColor(ORANGE)
      .font(B)
      .fontSize(7.5)
      .text("FLIGHT ITINERARY", X, 28, {
        width: W,
        align: "right",
        characterSpacing: 1,
      });
    doc
      .moveTo(X, 49)
      .lineTo(X + W, 49)
      .lineWidth(0.7)
      .strokeColor(LINE)
      .stroke();
  };

  const ensureSpace = (
    y: number,
    needed: number,
    continuationLabel?: string
  ): number => {
    if (y + needed <= CONTENT_BOTTOM) return y;
    doc.addPage();
    drawRunningHeader();
    if (continuationLabel) {
      doc
        .fillColor(ORANGE)
        .font(B)
        .fontSize(7.4)
        .text(`${continuationLabel} · CONTINUED`, X, NEXT_CONTENT_TOP, {
          width: W,
          characterSpacing: 1,
        });
      return NEXT_CONTENT_TOP + 18;
    }
    return NEXT_CONTENT_TOP;
  };

  const drawTripBanner = (y: number): number => {
    const firstFlight = payload.outbound.flights[0];
    const finalFlight =
      payload.outbound.flights[payload.outbound.flights.length - 1];
    const departureCode = payload.departureCode.toUpperCase();
    const arrivalCode = payload.arrivalCode.toUpperCase();
    const fromCity = firstFlight?.from.city ?? departureCode;
    const toCity = finalFlight?.to.city ?? arrivalCode;
    const routeLabel = `${fromCity} (${departureCode}) to ${toCity} (${arrivalCode})`;
    const tripDates =
      payload.tripType === "round" && payload.returnDate
        ? `${formatShortDate(payload.outboundDate)} – ${formatShortDate(payload.returnDate)}`
        : formatShortDate(payload.outboundDate);
    const tripMeta = `${tripDates} · ${payload.passengers.cabinClass}`;
    const barH = 68;
    const textW = W - 282;

    doc.rect(X, y, W, barH).fill(NAVY);
    doc
      .fillColor(WHITE)
      .font(B)
      .fontSize(20)
      .text("Your trip", X + 16, y + 6, { width: textW });
    doc
      .fillColor("#dfe9f6")
      .font(R)
      .fontSize(8.8)
      .text(fitText(routeLabel, R, 8.8, textW), X + 16, y + 36, {
        width: textW,
      });
    doc
      .fillColor("#afc5df")
      .font(R)
      .fontSize(7.3)
      .text(tripMeta, X + 16, y + 49, { width: textW });

    const fieldW = 96;
    const fieldGap = 10;
    const rightEdge = X + W - 16;
    const tripX = rightEdge - fieldW * 2 - fieldGap;
    const dateX = rightEdge - fieldW;
    doc
      .fillColor("#a9c0dc")
      .font(B)
      .fontSize(6.2)
      .text("TRIP", tripX, y + 15, {
        width: fieldW,
        characterSpacing: 0.7,
      });
    doc
      .fillColor(WHITE)
      .font(B)
      .fontSize(8.2)
      .text(
        payload.tripType === "round" ? "Round trip" : "One way",
        tripX,
        y + 25,
        { width: fieldW }
      );
    doc
      .fillColor("#a9c0dc")
      .font(B)
      .fontSize(6.2)
      .text("QUOTE DATE", dateX, y + 15, {
        width: fieldW,
        characterSpacing: 0.7,
      });
    doc
      .fillColor(WHITE)
      .font(B)
      .fontSize(8.2)
      .text(quotedLabel, dateX, y + 25, { width: fieldW });

    return y + barH;
  };

  const drawTripDetails = (y: number): number => {
    type DetailRow = {
      label: string;
      value: string;
      labelW: number;
      valueW: number;
    };

    const padX = 14;
    const padY = 10;
    const rowGap = 5;
    const leftX = X + padX;
    const rightW = 214;
    const rightX = X + W - padX - rightW;
    const leftW = rightX - 18 - leftX;
    const leftLabelW = 74;
    const rightLabelW = 64;

    const leftRows: DetailRow[] = [];
    const preparedFor = payload.preparedFor?.trim();
    if (preparedFor) {
      leftRows.push({
        label: "PREPARED FOR",
        value: preparedFor,
        labelW: leftLabelW,
        valueW: leftW - leftLabelW,
      });
    }
    leftRows.push({
      label: "TRAVELLERS",
      value: travellersLabel(payload),
      labelW: leftLabelW,
      valueW: leftW - leftLabelW,
    });

    const rightRows: DetailRow[] = [
      {
        label: "AGENCY",
        value: BRAND.toUpperCase(),
        labelW: rightLabelW,
        valueW: rightW - rightLabelW,
      },
      {
        label: "TELEPHONE",
        value: "+263 78 657 7594",
        labelW: rightLabelW,
        valueW: rightW - rightLabelW,
      },
    ];

    const measureRows = (rows: DetailRow[]): number =>
      rows.reduce((total, row, index) => {
        const labelH = h(row.label, B, 6.3, row.labelW);
        const valueH = h(row.value, B, 8.4, row.valueW);
        return total + Math.max(labelH, valueH) + (index ? rowGap : 0);
      }, 0);

    const bandH =
      Math.max(measureRows(leftRows), measureRows(rightRows)) + padY * 2;
    doc.rect(X, y, W, bandH).fill("#e4e9f0");

    const drawRows = (rows: DetailRow[], startX: number) => {
      let rowY = y + padY;
      rows.forEach((row) => {
        const labelH = h(row.label, B, 6.3, row.labelW);
        const valueH = h(row.value, B, 8.4, row.valueW);
        const rowH = Math.max(labelH, valueH);
        doc
          .fillColor("#52657e")
          .font(B)
          .fontSize(6.3)
          .text(row.label, startX, rowY + (rowH - labelH) / 2, {
            width: row.labelW,
            characterSpacing: 0.55,
          });
        doc
          .fillColor(INK)
          .font(B)
          .fontSize(8.4)
          .text(row.value, startX + row.labelW, rowY, {
            width: row.valueW,
          });
        rowY += rowH + rowGap;
      });
    };

    drawRows(leftRows, leftX);
    drawRows(rightRows, rightX);
    return y + bandH;
  };

  const drawAssistance = (y: number): number => {
    const stripH = 22;
    doc.rect(X, y, W, stripH).fill("#edf2f8");
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(6.4)
      .text("NEED HELP?", X + 14, y + 7.2, {
        width: 64,
        characterSpacing: 0.5,
      });
    doc
      .fillColor(MUTED)
      .font(R)
      .fontSize(7.4)
      .text(
        "Call +263 78 657 7594 or email bookings@arctravel.co.zw",
        X + 80,
        y + 6.2,
        { width: W - 94 }
      );
    return y + stripH;
  };

  const drawSectionTitle = (y: number, title: string): number => {
    const titleH = h(title, B, 11.5, W - 14);
    doc.rect(X, y + 2, 3, 12).fill(ORANGE);
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(11.5)
      .text(title, X + 11, y, { width: W - 14 });
    return y + titleH + 12;
  };

  const CARD_PAD_X = 16;
  const CARD_PAD_Y = 12;
  const LEFT_W = 156;
  const RIGHT_W = 158;
  const leftX = X + CARD_PAD_X;
  const rightX = X + W - CARD_PAD_X - RIGHT_W;
  const centerX = leftX + LEFT_W + 14;
  const centerW = rightX - 14 - centerX;

  interface SegmentLayout {
    height: number;
    headerH: number;
    headerTextW: number;
    airlineLine: string;
    cabinLabel: string;
    cabinPillW: number;
    cabinTextH: number;
    depTime: string;
    arrTime: string;
    depDateLabel: string;
    arrDateLabel: string;
    depCodeLine: string;
    arrCodeLine: string;
    depCodeH: number;
    arrCodeH: number;
    depAirportH: number;
    arrAirportH: number;
    timeH: number;
    dateH: number;
    blockH: number;
    durationLabel: string;
    durationH: number;
    lineOffset: number;
    directH: number;
    contentH: number;
  }

  const measureSegment = (segment: FlightQuoteSegment): SegmentLayout => {
    const dep = splitDateTime(segment.from.time);
    const arr = splitDateTime(segment.to.time);
    const depTime = dep.time || "—";
    const arrTime = arr.time || "—";
    const depDateLabel = formatDate(dep.date);
    const arrDateLabel = formatDate(arr.date);
    const depCodeLine =
      segment.from.city.toUpperCase() === segment.from.code.toUpperCase()
        ? segment.from.code.toUpperCase()
        : `${segment.from.code.toUpperCase()} · ${segment.from.city}`;
    const arrCodeLine =
      segment.to.city.toUpperCase() === segment.to.code.toUpperCase()
        ? segment.to.code.toUpperCase()
        : `${segment.to.code.toUpperCase()} · ${segment.to.city}`;
    const timeH = Math.max(
      h(depTime, B, 20.5, LEFT_W),
      h(arrTime, B, 20.5, RIGHT_W)
    );
    const dateH = Math.max(
      h(depDateLabel, R, 7.8, LEFT_W),
      h(arrDateLabel, R, 7.8, RIGHT_W)
    );
    const depCodeH = h(depCodeLine, B, 10.2, LEFT_W);
    const arrCodeH = h(arrCodeLine, B, 10.2, RIGHT_W);
    const depAirportH = h(segment.from.name, R, 7.8, LEFT_W);
    const arrAirportH = h(segment.to.name, R, 7.8, RIGHT_W);
    const blockH =
      timeH +
      2 +
      dateH +
      7 +
      Math.max(depCodeH, arrCodeH) +
      2 +
      Math.max(depAirportH, arrAirportH);

    const airlineLine = `${segment.airline} · ${segment.flightNumber}`;
    const cabinLabel = segment.cabin.toUpperCase();
    const naturalCabinW = w(cabinLabel, B, 6.6);
    const maxCabinTextW = 84;
    const cabinPillW = Math.min(naturalCabinW, maxCabinTextW) + 14;
    const cabinTextH = h(cabinLabel, B, 6.6, maxCabinTextW);
    const headerTextW = W - CARD_PAD_X * 2 - cabinPillW - 10;
    const headerTextH = h(airlineLine, B, 9.5, headerTextW);
    const headerH = Math.max(headerTextH, 14);

    const durationLabel = formatDuration(segment.duration);
    const durationH = h(durationLabel, B, 7.6, centerW);
    const directH = h("Direct", R, 7.2, centerW);
    const lineOffset = Math.max(timeH * 0.56, 1 + durationH + 4);
    const contentH = Math.max(blockH, lineOffset + 4 + directH);
    const height =
      CARD_PAD_Y + headerH + 8 + contentH + CARD_PAD_Y;

    return {
      height,
      headerH,
      headerTextW,
      airlineLine,
      cabinLabel,
      cabinPillW,
      cabinTextH,
      depTime,
      arrTime,
      depDateLabel,
      arrDateLabel,
      depCodeLine,
      arrCodeLine,
      depCodeH,
      arrCodeH,
      depAirportH,
      arrAirportH,
      timeH,
      dateH,
      blockH,
      durationLabel,
      durationH,
      lineOffset,
      directH,
      contentH,
    };
  };

  const drawSegment = (
    segment: FlightQuoteSegment,
    layout: SegmentLayout,
    y: number
  ): number => {
    doc.roundedRect(X, y, W, layout.height, 8).fillAndStroke(LIGHT, LINE);
    doc.roundedRect(X, y, 3.2, layout.height, 1.6).fill(ORANGE);

    const headerY = y + CARD_PAD_Y;
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(9.5)
      .text(layout.airlineLine, leftX, headerY, { width: layout.headerTextW });

    const cabinText = fitText(
      layout.cabinLabel,
      B,
      6.6,
      Math.max(1, layout.cabinPillW - 14)
    );
    const pillX = X + W - CARD_PAD_X - layout.cabinPillW;
    const pillY = headerY + (layout.headerH - 14) / 2;
    doc
      .roundedRect(pillX, pillY, layout.cabinPillW, 14, 7)
      .fill("#e7eef8");
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(6.6)
      .text(cabinText, pillX + 7, pillY + (14 - layout.cabinTextH) / 2, {
        width: layout.cabinPillW - 14,
        align: "center",
        lineBreak: false,
      });

    const timeTop = headerY + layout.headerH + 8;
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(20.5)
      .text(layout.depTime, leftX, timeTop, { width: LEFT_W });
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(20.5)
      .text(layout.arrTime, rightX, timeTop, {
        width: RIGHT_W,
        align: "right",
      });

    const datesY = timeTop + layout.timeH + 1;
    doc
      .fillColor(MUTED)
      .font(R)
      .fontSize(7.8)
      .text(layout.depDateLabel, leftX, datesY, { width: LEFT_W });
    doc
      .fillColor(MUTED)
      .font(R)
      .fontSize(7.8)
      .text(layout.arrDateLabel, rightX, datesY, {
        width: RIGHT_W,
        align: "right",
      });

    const codesY = datesY + layout.dateH + 7;
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(10.2)
      .text(layout.depCodeLine, leftX, codesY, { width: LEFT_W });
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(10.2)
      .text(layout.arrCodeLine, rightX, codesY, {
        width: RIGHT_W,
        align: "right",
      });

    const airportsY = codesY + Math.max(layout.depCodeH, layout.arrCodeH) + 2;
    doc
      .fillColor(MUTED)
      .font(R)
      .fontSize(7.8)
      .text(segment.from.name, leftX, airportsY, { width: LEFT_W });
    doc
      .fillColor(MUTED)
      .font(R)
      .fontSize(7.8)
      .text(segment.to.name, rightX, airportsY, {
        width: RIGHT_W,
        align: "right",
      });

    const durationY = timeTop + 1;
    const lineY = timeTop + layout.lineOffset;
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(7.6)
      .text(layout.durationLabel, centerX, durationY, {
        width: centerW,
        align: "center",
      });
    doc
      .moveTo(centerX + 3, lineY)
      .lineTo(centerX + centerW - 3, lineY)
      .lineWidth(0.8)
      .strokeColor("#c3cfdf")
      .stroke();
    doc.fillColor(NAVY).circle(centerX + 3, lineY, 2.1).fill();
    doc.fillColor(ORANGE).circle(centerX + centerW - 3, lineY, 2.1).fill();
    doc
      .fillColor(MUTED)
      .font(R)
      .fontSize(7.2)
      .text("Direct", centerX, lineY + 4, {
        width: centerW,
        align: "center",
      });

    return y + layout.height;
  };

  const drawLayover = (layover: FlightQuoteLayover, y: number) => {
    const layoverH = 24;
    const innerX = X + 16;
    const innerW = W - 32;
    doc
      .roundedRect(innerX, y, innerW, layoverH, 6)
      .fillAndStroke("#fff6eb", "#ffe2c4");
    doc
      .fillColor("#a15c05")
      .font(B)
      .fontSize(7.2)
      .text("LAYOVER", innerX + 12, y + 7.2, { characterSpacing: 0.5 });
    doc
      .fillColor(NAVY)
      .font(B)
      .fontSize(7.4)
      .text(
        fitText(
          `${layover.name} (${layover.code.toUpperCase()})`,
          B,
          7.4,
          innerW - 215
        ),
        innerX + 62,
        y + 7,
        { width: innerW - 215 }
      );
    doc
      .fillColor(MUTED)
      .font(B)
      .fontSize(7.2)
      .text(
        `${formatDuration(layover.duration)}${layover.overnight ? " · Overnight" : ""}`,
        innerX,
        y + 8,
        { width: innerW - 12, align: "right" }
      );
  };

  const drawLegHeader = (label: string, leg: FlightQuoteLeg, y: number): number => {
    const first = leg.flights[0];
    const firstDep = splitDateTime(first.from.time);
    const stops = leg.flights.length - 1;
    const stopCodes = leg.layovers
      .slice(0, stops)
      .map((layover) => layover.code.toUpperCase())
      .filter(Boolean)
      .join(" · ");
    const stopsText =
      stops === 0
        ? "Direct"
        : `${stops} stop${stops > 1 ? "s" : ""}${stopCodes ? ` · ${stopCodes}` : ""}`;
    const summary = [
      formatDate(firstDep.date || payload.outboundDate),
      formatDuration(leg.totalDuration),
      stopsText,
    ].join(" · ");

    doc
      .fillColor(ORANGE)
      .font(B)
      .fontSize(7.8)
      .text(label, X, y, { width: 100, characterSpacing: 1 });
    doc
      .fillColor(MUTED)
      .font(R)
      .fontSize(7.8)
      .text(summary, X, y, { width: W, align: "right" });
    return y + 18;
  };

  const drawFareCard = (y: number): number => {
    const cardH = 82;
    const rightW = 164;
    const rightX = X + W - 17 - rightW;
    const priceText = `US$${finalTotal.toFixed(2)}`;
    let priceSize = 23;
    while (
      priceSize > 15 &&
      w(priceText, B, priceSize) > rightX - 10 - (X + 20)
    ) {
      priceSize -= 1;
    }
    const count = travellersCount(payload);

    doc.roundedRect(X, y, W, cardH, 11).fill(NAVY);
    doc.roundedRect(X, y, 3.8, cardH, 1.9).fill(ORANGE);
    doc
      .fillColor(ORANGE)
      .font(B)
      .fontSize(7)
      .text("TOTAL FARE", X + 20, y + 13, { characterSpacing: 1.1 });
    doc
      .fillColor(WHITE)
      .font(B)
      .fontSize(priceSize)
      .text(priceText, X + 20, y + 25, {
        width: rightX - 10 - (X + 20),
      });
    doc
      .fillColor("#b9cce4")
      .font(R)
      .fontSize(7.4)
      .text("Includes taxes and service fees.", X + 20, y + 61, {
        width: rightX - 10 - (X + 20),
      });

    doc
      .fillColor(WHITE)
      .font(B)
      .fontSize(6.7)
      .text(`FOR ${count} TRAVELLER${count === 1 ? "" : "S"}`, X, y + 17, {
        width: W - 17,
        align: "right",
        characterSpacing: 0.7,
      });
    doc
      .fillColor("#ffac53")
      .font(B)
      .fontSize(7.2)
      .text("ALL-IN PRICE", X, y + 34, {
        width: W - 17,
        align: "right",
        characterSpacing: 0.7,
      });
    doc
      .fillColor("#a8bfdb")
      .font(R)
      .fontSize(7.4)
      .text(`Quoted ${quotedLabel}`, X, y + 50, {
        width: W - 17,
        align: "right",
      });
    return y + cardH;
  };

  const drawNotes = (y: number): number => {
    const bullets = [
      "This is a live fare quote, not a ticket. Fares and seats are subject to availability until booked and paid.",
      "Flight times are local to each airport. Baggage and change conditions follow the airline's fare rules.",
      "To secure this fare or arrange your travel, contact Arc Travel & Tours using the details below.",
    ];
    const title = "IMPORTANT INFORMATION";
    const titleH = h(title, B, 7.2, W);
    const bulletHeights = bullets.map((text) => {
      doc.font(R).fontSize(8.1);
      return doc.heightOfString(text, { width: W - 12, lineGap: 1.2 });
    });
    const bulletsGap = 4;
    const totalH =
      titleH +
      7 +
      bulletHeights.reduce((sum, height) => sum + height, 0) +
      bulletsGap * (bullets.length - 1);

    let cursor = ensureSpace(y, totalH);
    doc
      .fillColor(ORANGE)
      .font(B)
      .fontSize(7.2)
      .text(title, X, cursor, { width: W, characterSpacing: 1 });
    cursor += titleH + 7;
    bullets.forEach((text, index) => {
      doc.fillColor(ORANGE).circle(X + 2.2, cursor + 4.2, 1.5).fill();
      doc
        .fillColor(MUTED)
        .font(R)
        .fontSize(8.1)
        .text(text, X + 12, cursor, { width: W - 12, lineGap: 1.2 });
      cursor += bulletHeights[index] + bulletsGap;
    });
    return cursor - bulletsGap;
  };

  const drawFooter = (pageNumber: number, pageCount: number) => {
    doc.rect(0, FOOTER_Y, PAGE_W, FOOTER_H).fill(NAVY);
    doc.rect(X, FOOTER_Y + 12, 2.2, 26).fill(ORANGE);
    doc
      .fillColor(WHITE)
      .font(B)
      .fontSize(8.4)
      .text(BRAND, X + 10, FOOTER_Y + 9, { width: W - 80 });
    doc
      .fillColor("#bcd0e8")
      .font(R)
      .fontSize(7.3)
      .text(
        "bookings@arctravel.co.zw  ·  +263 78 657 7594  ·  www.arctravel.co.zw",
        X + 10,
        FOOTER_Y + 24,
        { width: W - 70 }
      );
    doc
      .fillColor(WHITE)
      .font(R)
      .fontSize(7.4)
      .text(`Page ${pageNumber} of ${pageCount}`, X, FOOTER_Y + 16, {
        width: W,
        align: "right",
      });
  };

  // ── Page one ────────────────────────────────────────────────────────────
  drawFirstPageHeader();
  let y = FIRST_CONTENT_TOP;
  y = drawTripBanner(y);
  y = drawTripDetails(y);
  y = drawAssistance(y);
  y += 14;
  y = drawSectionTitle(y, "Flight details");

  const legs: { label: string; leg: FlightQuoteLeg }[] = [
    {
      label: payload.tripType === "round" ? "OUTBOUND" : "FLIGHT",
      leg: payload.outbound,
    },
    ...(payload.tripType === "round" && payload.return
      ? [{ label: "RETURN", leg: payload.return }]
      : []),
  ];

  legs.forEach(({ label, leg }, legIndex) => {
    if (legIndex > 0) y += SECTION_GAP;

    const firstLayout = measureSegment(leg.flights[0]);
    const firstLayover = leg.flights.length > 1 ? leg.layovers[0] : undefined;
    const firstBlockH =
      firstLayout.height + (firstLayover ? 8 + 24 : 0);
    y = ensureSpace(y, 18 + firstBlockH);
    y = drawLegHeader(label, leg, y);

    leg.flights.forEach((segment, segmentIndex) => {
      if (segmentIndex > 0) y += 8;
      const layout = measureSegment(segment);
      const layover =
        segmentIndex < leg.flights.length - 1
          ? leg.layovers[segmentIndex]
          : undefined;
      const blockH = layout.height + (layover ? 8 + 24 : 0);
      if (segmentIndex > 0) {
        y = ensureSpace(y, blockH, label);
      }
      y = drawSegment(segment, layout, y);
      if (layover) {
        drawLayover(layover, y + 8);
        y += 8 + 24;
      }
    });
  });

  y += 14;
  y = ensureSpace(y, 82);
  y = drawFareCard(y);
  y += 15;
  drawNotes(y);

  // Footers are painted once all pages exist so each one can show "Page X of Y".
  const range = doc.bufferedPageRange();
  for (let index = 0; index < range.count; index += 1) {
    doc.switchToPage(range.start + index);
    drawFooter(index + 1, range.count);
  }
}
