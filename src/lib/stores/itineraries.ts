// Itinerary store: DB-backed itineraries + their segments.
//
// An itinerary is stored as one row plus ordered segment rows. Segments keep
// their section/group placement so the renderer can rebuild the document, and
// dates/times stay TEXT (local-time documents — see schema.ts).
import { randomUUID } from "node:crypto";
import { getPool, queryRows, queryOne } from "@/lib/db";
import { cached, invalidateAll } from "@/lib/cache";
import type {
  ItineraryFlight,
  ItineraryGroup,
  ItinerarySection,
  ItinerarySpec,
} from "@/lib/itinerary/pdf";

export const ITINERARY_STATUSES = ["draft", "sent", "confirmed", "travelled", "cancelled"] as const;
export type ItineraryStatus = (typeof ITINERARY_STATUSES)[number];

export interface ItineraryInput {
  id: string;
  token: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  title: string;
  subtitle: string;
  status: ItineraryStatus;
  closingNote: string;
  currency: string;
  totalAmount: number | null;
  published: boolean;
  sections: ItinerarySection[];
}

export interface ItinerarySummary {
  id: string;
  token: string;
  clientName: string;
  clientEmail: string;
  title: string;
  subtitle: string;
  status: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  segmentCount: number;
}

interface ItineraryRow {
  id: string;
  token: string;
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  title: string | null;
  subtitle: string | null;
  status: string;
  closing_note: string | null;
  currency: string;
  total_amount: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
}

interface SegmentRow {
  id: string;
  section_label: string | null;
  section_title: string | null;
  group_heading: string | null;
  kind: string;
  airline: string | null;
  flight_number: string | null;
  cabin: string | null;
  duration: string | null;
  from_city: string | null;
  from_code: string | null;
  from_airport: string | null;
  to_city: string | null;
  to_code: string | null;
  to_airport: string | null;
  depart_date: string | null;
  depart_time: string | null;
  arrive_time: string | null;
  check_in_time: string | null;
  check_in_note: string | null;
  baggage: string | null;
  booking_ref: string | null;
  ticket_number: string | null;
  notes: string | null;
}

const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v.trim() : fallback);
const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : Number.parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : null;
};

export function newItineraryId(): string {
  return `itn_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

/** URL-safe, unguessable public token. */
export function newItineraryToken(): string {
  return randomUUID().replace(/-/g, "");
}

function sanitizePlace(v: unknown): ItineraryFlight["from"] {
  const o = (v ?? {}) as Record<string, unknown>;
  return { city: str(o.city), code: str(o.code).toUpperCase(), airport: str(o.airport) };
}

/** Validate and normalise an itinerary payload coming from the admin UI. */
export function sanitizeItinerary(body: Record<string, unknown>): ItineraryInput {
  const status = str(body.status) as ItineraryStatus;
  const rawSections = Array.isArray(body.sections) ? body.sections : [];

  const sections: ItinerarySection[] = rawSections.map((rawSection, sIdx) => {
    const section = (rawSection ?? {}) as Record<string, unknown>;
    const rawGroups = Array.isArray(section.groups) ? section.groups : [];
    const groups: ItineraryGroup[] = rawGroups.map((rawGroup) => {
      const group = (rawGroup ?? {}) as Record<string, unknown>;
      const rawFlights = Array.isArray(group.flights) ? group.flights : [];
      const flights: ItineraryFlight[] = rawFlights.map((rawFlight) => {
        const f = (rawFlight ?? {}) as Record<string, unknown>;
        return {
          airline: str(f.airline),
          flight: str(f.flight),
          cabin: str(f.cabin) || undefined,
          from: sanitizePlace(f.from),
          to: sanitizePlace(f.to),
          date: str(f.date),
          dep: str(f.dep),
          arr: str(f.arr),
          checkIn: str(f.checkIn) || undefined,
          checkInNote: str(f.checkInNote) || undefined,
        };
      });
      return {
        heading: str(group.heading) || undefined,
        flights: flights.length ? flights : undefined,
        note: str(group.note) || undefined,
        noteColor: str(group.noteColor) || undefined,
      };
    });
    return {
      label: str(section.label) || `Section ${sIdx + 1}`,
      title: str(section.title),
      info: Array.isArray(section.info)
        ? (section.info as Record<string, unknown>[]).map((p) => ({
            label: str(p?.label),
            value: str(p?.value),
          }))
        : undefined,
      groups,
    };
  });

  return {
    id: str(body.id) || newItineraryId(),
    token: str(body.token) || newItineraryToken(),
    clientName: str(body.clientName),
    clientEmail: str(body.clientEmail),
    clientPhone: str(body.clientPhone),
    title: str(body.title) || "Travel Itinerary",
    subtitle: str(body.subtitle) || "Travel Itinerary",
    status: (ITINERARY_STATUSES as readonly string[]).includes(status) ? status : "draft",
    closingNote: str(body.closingNote),
    currency: str(body.currency) || "USD",
    totalAmount: num(body.totalAmount),
    published: body.published === true,
    sections,
  };
}

/** Admin list. Returns null when the DB is unavailable. */
export async function adminListItineraries(): Promise<ItinerarySummary[] | null> {
  return cached("itineraries:list", 15_000, async () => {
    const rows = await queryRows<ItineraryRow & { segment_count: string }>(
      `SELECT i.*, COUNT(s.id) AS segment_count
         FROM itineraries i
         LEFT JOIN itinerary_segments s ON s.itinerary_id = i.id
        GROUP BY i.id
        ORDER BY i.updated_at DESC`
    );
    if (!rows) return null;
    return rows.map((r) => ({
      id: r.id,
      token: r.token,
      clientName: r.client_name,
      clientEmail: r.client_email ?? "",
      title: r.title ?? "",
      subtitle: r.subtitle ?? "",
      status: r.status,
      published: r.published,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      segmentCount: Number(r.segment_count ?? 0),
    }));
  });
}

function segmentsToSections(rows: SegmentRow[]): ItinerarySection[] {
  const sections: ItinerarySection[] = [];
  for (const row of rows) {
    const label = row.section_label ?? "Section";
    let section = sections.find((s) => s.label === label);
    if (!section) {
      section = { label, title: row.section_title ?? "", groups: [] };
      sections.push(section);
    }
    const heading = row.group_heading ?? "";
    let group = section.groups!.find((g) => (g.heading ?? "") === heading);
    if (!group) {
      group = { heading: heading || undefined, flights: [] };
      section.groups!.push(group);
    }
    if (row.kind === "note") {
      group.note = row.notes ?? "";
    } else {
      group.flights!.push({
        airline: row.airline ?? "",
        flight: row.flight_number ?? "",
        cabin: row.cabin ?? undefined,
        from: { city: row.from_city ?? "", code: row.from_code ?? "", airport: row.from_airport ?? "" },
        to: { city: row.to_city ?? "", code: row.to_code ?? "", airport: row.to_airport ?? "" },
        date: row.depart_date ?? "",
        dep: row.depart_time ?? "",
        arr: row.arrive_time ?? "",
        checkIn: row.check_in_time ?? undefined,
        checkInNote: row.check_in_note ?? undefined,
      });
    }
  }
  return sections;
}

/** Turn a stored itinerary into the renderer's spec. */
export function itineraryToSpec(row: ItineraryRow, segments: SegmentRow[]): ItinerarySpec {
  return {
    title: row.title ?? "Travel Itinerary",
    subtitle: row.subtitle ?? "Travel Itinerary",
    passenger: {
      name: row.client_name,
      email: row.client_email ?? undefined,
    },
    sections: segmentsToSections(segments),
    closingNote: row.closing_note ?? undefined,
  };
}

async function loadItinerary(where: string, value: string): Promise<ItinerarySpec | null> {
  const row = await queryOne<ItineraryRow>(`SELECT * FROM itineraries WHERE ${where} = $1`, [value]);
  if (!row) return null;
  const segments = await queryRows<SegmentRow>(
    "SELECT * FROM itinerary_segments WHERE itinerary_id = $1 ORDER BY sort_order ASC",
    [row.id]
  );
  return itineraryToSpec(row, segments ?? []);
}

/** Turn a stored itinerary into the editable input shape. */
export function itineraryToInput(row: ItineraryRow, segments: SegmentRow[]): ItineraryInput {
  return {
    id: row.id,
    token: row.token,
    clientName: row.client_name,
    clientEmail: row.client_email ?? "",
    clientPhone: row.client_phone ?? "",
    title: row.title ?? "Travel Itinerary",
    subtitle: row.subtitle ?? "Travel Itinerary",
    status: (ITINERARY_STATUSES as readonly string[]).includes(row.status)
      ? (row.status as ItineraryStatus)
      : "draft",
    closingNote: row.closing_note ?? "",
    currency: row.currency,
    totalAmount: row.total_amount ? Number(row.total_amount) : null,
    published: row.published,
    sections: segmentsToSections(segments),
  };
}

/** Admin read by id, in editable form (includes token/status/published). */
export async function adminGetItinerary(id: string): Promise<ItineraryInput | null> {
  const row = await queryOne<ItineraryRow>("SELECT * FROM itineraries WHERE id = $1", [id]);
  if (!row) return null;
  const segments = await queryRows<SegmentRow>(
    "SELECT * FROM itinerary_segments WHERE itinerary_id = $1 ORDER BY sort_order ASC",
    [row.id]
  );
  return itineraryToInput(row, segments ?? []);
}

/** Admin read by id. */
export async function adminGetItinerarySpec(id: string): Promise<ItinerarySpec | null> {
  return loadItinerary("id", id);
}

/** Public read by token — only published itineraries. */
export async function getPublishedItinerarySpec(token: string): Promise<ItinerarySpec | null> {
  const row = await queryOne<ItineraryRow>(
    "SELECT * FROM itineraries WHERE token = $1 AND published = TRUE",
    [token]
  );
  if (!row) return null;
  const segments = await queryRows<SegmentRow>(
    "SELECT * FROM itinerary_segments WHERE itinerary_id = $1 ORDER BY sort_order ASC",
    [row.id]
  );
  return itineraryToSpec(row, segments ?? []);
}

/**
 * Create or replace an itinerary. The row and its segments are written in one
 * transaction so a failure can't leave a half-built document.
 */
export async function upsertItinerary(input: ItineraryInput): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO itineraries
         (id, token, client_name, client_email, client_phone, title, subtitle, status,
          closing_note, currency, total_amount, published)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (id) DO UPDATE SET
         client_name=EXCLUDED.client_name, client_email=EXCLUDED.client_email,
         client_phone=EXCLUDED.client_phone, title=EXCLUDED.title, subtitle=EXCLUDED.subtitle,
         status=EXCLUDED.status, closing_note=EXCLUDED.closing_note, currency=EXCLUDED.currency,
         total_amount=EXCLUDED.total_amount, published=EXCLUDED.published, updated_at=now()`,
      [
        input.id,
        input.token,
        input.clientName,
        input.clientEmail || null,
        input.clientPhone || null,
        input.title,
        input.subtitle,
        input.status,
        input.closingNote || null,
        input.currency,
        input.totalAmount,
        input.published,
      ]
    );

    await client.query("DELETE FROM itinerary_segments WHERE itinerary_id = $1", [input.id]);

    let order = 0;
    for (const section of input.sections) {
      for (const group of section.groups ?? []) {
        for (const f of group.flights ?? []) {
          await client.query(
            `INSERT INTO itinerary_segments
               (id, itinerary_id, section_label, section_title, group_heading, kind,
                airline, flight_number, cabin, from_city, from_code, from_airport,
                to_city, to_code, to_airport, depart_date, depart_time, arrive_time,
                check_in_time, check_in_note, notes, sort_order)
             VALUES ($1,$2,$3,$4,$5,'flight',$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
            [
              `seg_${randomUUID().replace(/-/g, "").slice(0, 20)}`,
              input.id,
              section.label ?? null,
              section.title,
              group.heading ?? null,
              f.airline,
              f.flight,
              f.cabin ?? null,
              f.from.city,
              f.from.code,
              f.from.airport,
              f.to.city,
              f.to.code,
              f.to.airport,
              f.date,
              f.dep,
              f.arr,
              f.checkIn ?? null,
              f.checkInNote ?? null,
              null,
              order++,
            ]
          );
        }
        if (group.note) {
          await client.query(
            `INSERT INTO itinerary_segments
               (id, itinerary_id, section_label, section_title, group_heading, kind, notes, sort_order)
             VALUES ($1,$2,$3,$4,$5,'note',$6,$7)`,
            [
              `seg_${randomUUID().replace(/-/g, "").slice(0, 20)}`,
              input.id,
              section.label ?? null,
              section.title,
              group.heading ?? null,
              group.note,
              order++,
            ]
          );
        }
      }
    }

    await client.query("COMMIT");
    invalidateAll();
    return true;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("[itineraries] upsert failed:", err);
    return false;
  } finally {
    client.release();
  }
}

export async function deleteItinerary(id: string): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  try {
    // itinerary_segments has ON DELETE CASCADE
    await pool.query("DELETE FROM itineraries WHERE id = $1", [id]);
    invalidateAll();
    return true;
  } catch (err) {
    console.error("[itineraries] delete failed:", err);
    return false;
  }
}
