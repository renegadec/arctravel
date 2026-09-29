"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/staff/form-fields";
import type { Payment } from "@/lib/stores/payments";
import { Check, Copy, Loader2, Plus, Receipt, Trash2, X } from "lucide-react";

const STATUS_STYLE: Record<string, string> = {
  requested: "bg-amber-500/10 text-amber-700",
  paid: "bg-emerald-500/10 text-emerald-700",
  cancelled: "bg-muted text-muted-foreground",
};

/**
 * Payments are loaded on the server (see the itinerary page) and refreshed via
 * router.refresh() after a mutation — no state-setting effects.
 */
export default function PaymentsPanel({
  itineraryId,
  token,
  currency = "USD",
  payments,
}: {
  itineraryId: string;
  token?: string;
  currency?: string;
  payments: Payment[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [form, setForm] = useState({
    kind: "deposit",
    label: "Deposit",
    amount: "",
    method: "bank_transfer",
    dueDate: "",
    note: "",
  });

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function request(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amount = Number.parseFloat(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    try {
      const res = await fetch(`/api/admin/itineraries/${itineraryId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount, currency }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not create the request.");
        return;
      }
      setForm({ ...form, amount: "", note: "" });
      refresh();
    } catch {
      setError("Could not create the request.");
    }
  }

  async function setStatus(id: string, status: string) {
    setError("");
    const res = await fetch(`/api/admin/itineraries/${itineraryId}/payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).catch(() => null);
    if (res && !res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not update the payment.");
      return;
    }
    refresh();
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this payment request?")) return;
    await fetch(`/api/admin/itineraries/${itineraryId}/payments/${id}`, { method: "DELETE" }).catch(
      () => {}
    );
    refresh();
  }

  async function copy(reference: string) {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(reference);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      // clipboard unavailable — the reference is visible anyway
    }
  }

  const requested = payments
    .filter((p) => p.status === "requested")
    .reduce((s, p) => s + p.amount, 0);
  const paid = payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Payments
        </h2>
        <p className="text-xs text-muted-foreground">
          Outstanding{" "}
          <span className="font-semibold text-foreground">
            {currency} {requested.toFixed(2)}
          </span>
          {" · "}Received{" "}
          <span className="font-semibold text-foreground">
            {currency} {paid.toFixed(2)}
          </span>
          {pending && <Loader2 className="ml-2 inline h-3 w-3 animate-spin" />}
        </p>
      </div>

      {payments.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No payment requests yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {payments.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {p.label || p.kind} · {p.currency} {p.amount.toFixed(2)}
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                      STATUS_STYLE[p.status] ?? "bg-muted text-muted-foreground"
                    }`}
                  >
                    {p.status}
                  </span>
                </p>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <button
                    type="button"
                    onClick={() => copy(p.reference)}
                    className="inline-flex items-center gap-1 font-mono underline decoration-dotted"
                    title="Copy reference"
                  >
                    {p.reference}
                    {copied === p.reference ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  </button>
                  {p.method ? <span>· {p.method.replace("_", " ")}</span> : null}
                  {p.dueDate ? <span>· due {p.dueDate}</span> : null}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {p.status !== "paid" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() => setStatus(p.id, "paid")}
                  >
                    <Check className="h-4 w-4" /> Mark paid
                  </Button>
                )}
                {p.status === "paid" && token && (
                  <a
                    href={`/api/itineraries/${token}/receipts/${p.id}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Open receipt"
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Receipt className="h-4 w-4" />
                  </a>
                )}
                {p.status === "requested" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => setStatus(p.id, "cancelled")}
                    title="Cancel request"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => remove(p.id)}
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={request} className="mt-5 border-t border-border pt-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Request a payment
        </p>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Type">
            <select
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value })}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              <option value="deposit">Deposit</option>
              <option value="balance">Balance</option>
              <option value="full">Full amount</option>
            </select>
          </Field>
          <Field label="Label">
            <Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </Field>
          <Field label={`Amount (${currency})`}>
            <Input
              inputMode="decimal"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0.00"
            />
          </Field>
          <Field label="Method">
            <select
              value={form.method}
              onChange={(e) => setForm({ ...form, method: e.target.value })}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              <option value="bank_transfer">Bank transfer</option>
              <option value="ecocash">EcoCash</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Due date" hint="Optional, e.g. 20 Oct 2026">
            <Input value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </Field>
          <div className="sm:col-span-3">
            <Field
              label="Payment instructions shown to the client"
              hint="Bank details, EcoCash number, etc."
            >
              <Textarea
                rows={2}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </Field>
          </div>
        </div>
        <Button type="submit" disabled={pending} className="mt-3">
          <Plus className="h-4 w-4" /> Create request
        </Button>
      </form>

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </section>
  );
}
