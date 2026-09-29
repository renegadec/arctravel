// Deposit / balance requests against an itinerary.
//
// Today the client pays offline (bank transfer or EcoCash) quoting a short
// reference, and staff mark it paid. `provider`/`provider_ref` exist so an
// automated gateway (e.g. Paynow) can be slotted in without changing the UI or
// the data model.
import { randomUUID } from "node:crypto";
import { getPool, queryRows } from "@/lib/db";
import { cached, invalidateAll } from "@/lib/cache";

export const PAYMENT_KINDS = ["deposit", "balance", "full"] as const;
export const PAYMENT_STATUSES = ["requested", "paid", "cancelled"] as const;
export const PAYMENT_METHODS = ["bank_transfer", "ecocash", "cash", "card", "other"] as const;

export type PaymentKind = (typeof PAYMENT_KINDS)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Brand-neutral so a rename doesn't invalidate references clients already hold. */
const REF_PREFIX = "TRV";

export interface Payment {
  id: string;
  itineraryId: string;
  kind: PaymentKind;
  label: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string;
  reference: string;
  provider: string;
  note: string;
  dueDate: string;
  requestedAt: string;
  paidAt: string | null;
}

export interface PaymentSummary {
  requested: number;
  paid: number;
  outstanding: number;
  currency: string;
}

interface PaymentRow {
  id: string;
  itinerary_id: string;
  kind: string;
  label: string | null;
  amount: string;
  currency: string;
  status: string;
  method: string | null;
  reference: string;
  provider: string;
  note: string | null;
  due_date: string | null;
  requested_at: string;
  paid_at: string | null;
}

function rowToPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    itineraryId: row.itinerary_id,
    kind: row.kind as PaymentKind,
    label: row.label ?? "",
    amount: Number(row.amount ?? 0),
    currency: row.currency,
    status: row.status as PaymentStatus,
    method: row.method ?? "",
    reference: row.reference,
    provider: row.provider,
    note: row.note ?? "",
    dueDate: row.due_date ?? "",
    requestedAt: row.requested_at,
    paidAt: row.paid_at,
  };
}

/** Human-quotable reference, e.g. TRV-7K2M9Q. */
export function newPaymentReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alikes
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `${REF_PREFIX}-${code}`;
}

const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v.trim() : fallback);
const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number.parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

/** Open the DB-backed table only when the schema exists. */
async function ready(): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  try {
    await pool.query("SELECT 1 FROM itinerary_payments LIMIT 1");
    return true;
  } catch {
    return false;
  }
}

export async function adminListPayments(itineraryId: string): Promise<Payment[] | null> {
  return cached(`payments:${itineraryId}`, 10_000, async () => {
    if (!(await ready())) return null;
    const rows = await queryRows<PaymentRow>(
      "SELECT * FROM itinerary_payments WHERE itinerary_id = $1 ORDER BY requested_at DESC",
      [itineraryId]
    );
    if (!rows) return null;
    return rows.map(rowToPayment);
  });
}

/** Active payments for a published itinerary, addressed by its share token. */
export async function publicListPaymentsByToken(token: string): Promise<Payment[]> {
  const rows = await queryRows<PaymentRow>(
    `SELECT p.* FROM itinerary_payments p
       JOIN itineraries i ON i.id = p.itinerary_id
      WHERE i.token = $1 AND i.published = TRUE AND p.status <> 'cancelled'
      ORDER BY p.requested_at ASC`,
    [token]
  );
  return (rows ?? []).map(rowToPayment);
}

export async function createPayment(input: {
  itineraryId: string;
  kind: PaymentKind;
  label: string;
  amount: number;
  currency: string;
  method: string;
  note: string;
  dueDate: string;
}): Promise<Payment | null> {
  const pool = getPool();
  if (!pool) return null;
  const id = `pay_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
  const reference = newPaymentReference();
  try {
    const res = await pool.query<PaymentRow>(
      `INSERT INTO itinerary_payments
         (id, itinerary_id, kind, label, amount, currency, method, reference, note, due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        id,
        input.itineraryId,
        input.kind,
        input.label || null,
        input.amount,
        input.currency,
        input.method || null,
        reference,
        input.note || null,
        input.dueDate || null,
      ]
    );
    invalidateAll();
    return res.rows[0] ? rowToPayment(res.rows[0]) : null;
  } catch (err) {
    console.error("[payments] create failed:", err);
    return null;
  }
}

export async function updatePaymentStatus(
  id: string,
  status: PaymentStatus
): Promise<Payment | null> {
  const pool = getPool();
  if (!pool) return null;
  try {
    const res = await pool.query<PaymentRow>(
      `UPDATE itinerary_payments
          SET status = $2,
              paid_at = CASE WHEN $2 = 'paid' THEN now() ELSE NULL END,
              updated_at = now()
        WHERE id = $1
        RETURNING *`,
      [id, status]
    );
    invalidateAll();
    return res.rows[0] ? rowToPayment(res.rows[0]) : null;
  } catch (err) {
    console.error("[payments] update failed:", err);
    return null;
  }
}

export async function deletePayment(id: string): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  try {
    await pool.query("DELETE FROM itinerary_payments WHERE id = $1", [id]);
    invalidateAll();
    return true;
  } catch (err) {
    console.error("[payments] delete failed:", err);
    return false;
  }
}

export function summarisePayments(payments: Payment[]): PaymentSummary {
  const currency = payments[0]?.currency ?? "USD";
  let requested = 0;
  let paid = 0;
  for (const p of payments) {
    if (p.status === "paid") paid += p.amount;
    else if (p.status === "requested") requested += p.amount;
  }
  return { requested, paid, outstanding: requested, currency };
}

/** Parse an untrusted payload into a valid create-payment input. */
export function sanitizePayment(
  body: Record<string, unknown>,
  itineraryId: string,
  defaultCurrency = "USD"
) {
  const kind = str(body.kind, "deposit") as PaymentKind;
  const method = str(body.method);
  return {
    itineraryId,
    kind: (PAYMENT_KINDS as readonly string[]).includes(kind) ? kind : ("deposit" as PaymentKind),
    label: str(body.label),
    amount: num(body.amount),
    currency: str(body.currency) || defaultCurrency,
    method: (PAYMENT_METHODS as readonly string[]).includes(method) ? method : "bank_transfer",
    note: str(body.note),
    dueDate: str(body.dueDate),
  };
}
