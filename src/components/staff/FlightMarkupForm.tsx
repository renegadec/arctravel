"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Check, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  applyFlightMarkup,
  cloneDefaultFlightMarkupTiers,
  MAX_FLIGHT_MARKUP_TIERS,
  validateFlightMarkupTiers,
  type FlightMarkupTier,
} from "@/lib/flight-markup";

const fmtMoney = (value: number) =>
  `US$${value.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

export default function FlightMarkupForm({
  initialTiers,
}: {
  initialTiers: FlightMarkupTier[];
}) {
  const [tiers, setTiers] = useState<FlightMarkupTier[]>(initialTiers);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const validation = useMemo(
    () => validateFlightMarkupTiers(tiers),
    [tiers]
  );

  const previews = useMemo(() => {
    if (!validation.ok) return [];
    const validTiers = validation.tiers;
    return validTiers.map((tier, index) => {
      const previousLimit =
        index === 0 ? 0 : (validTiers[index - 1].upTo ?? 0);
      const fare =
        tier.upTo === null
          ? Math.max(previousLimit + 1, 5000)
          : Math.max(
              previousLimit + 1,
              Math.floor((previousLimit + 1 + tier.upTo) / 2)
            );
      return { fare, ...applyFlightMarkup(fare, validTiers) };
    });
  }, [validation]);

  function markChanged() {
    setSaved(false);
    setError("");
  }

  function updateTier(index: number, patch: Partial<FlightMarkupTier>) {
    markChanged();
    setTiers((current) =>
      current.map((tier, tierIndex) =>
        tierIndex === index ? { ...tier, ...patch } : tier
      )
    );
  }

  function addBand() {
    if (tiers.length >= MAX_FLIGHT_MARKUP_TIERS) return;
    markChanged();
    setTiers((current) => {
      const lastRate = current[current.length - 1]?.rate ?? 0;
      const lastFinite =
        current.length > 1
          ? (current[current.length - 2]?.upTo ?? 0)
          : 0;
      return [
        ...current.slice(0, -1),
        { upTo: lastFinite + 1000, rate: lastRate },
        { upTo: null, rate: lastRate },
      ];
    });
  }

  function removeBand(index: number) {
    if (tiers.length <= 1) return;
    markChanged();
    setTiers((current) => current.filter((_, tierIndex) => tierIndex !== index));
  }

  function resetDefaults() {
    markChanged();
    setTiers(cloneDefaultFlightMarkupTiers());
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/flight-markup", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tiers: validation.tiers }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not save the markup rules.");
        return;
      }
      setTiers(data.tiers || validation.tiers);
      setSaved(true);
    } catch {
      setError("Save failed — check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Markup by airline fare
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Applied to the fare before markup, per traveller, in USD. The
              final band is always open-ended.
            </p>
          </div>
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-[#002a62]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to defaults
          </button>
        </div>

        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
          <div className="hidden grid-cols-[minmax(0,1fr)_150px_44px] gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:grid">
            <span>Fare band</span>
            <span>Markup</span>
            <span className="sr-only">Remove</span>
          </div>

          {tiers.map((tier, index) => {
            const isLast = index === tiers.length - 1;
            const from =
              index === 0 ? 0 : (tiers[index - 1].upTo ?? 0) + 1;

            return (
              <div
                key={index}
                className="grid gap-3 border-b border-slate-100 px-4 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_150px_44px] sm:items-center sm:gap-4"
              >
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:hidden">
                    Fare band
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-700 sm:mt-0">
                    <span className="font-medium">{fmtMoney(from)}</span>
                    {isLast ? (
                      <span className="text-muted-foreground">and above</span>
                    ) : (
                      <>
                        <span className="text-muted-foreground">to</span>
                        <div className="relative w-[126px]">
                          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                            $
                          </span>
                          <Input
                            aria-label={`Band ${index + 1} upper limit in USD`}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            step={1}
                            value={tier.upTo ?? ""}
                            onChange={(event) =>
                              updateTier(index, {
                                upTo:
                                  event.target.value === ""
                                    ? null
                                    : Number(event.target.value),
                              })
                            }
                            className="h-9 pl-6 text-sm"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-end justify-between gap-3 sm:contents">
                  <div>
                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:hidden">
                      Markup
                    </label>
                    <div className="relative mt-1 w-[110px] sm:mt-0">
                      <Input
                        aria-label={`Band ${index + 1} markup percentage`}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={500}
                        step={0.5}
                        value={tier.rate}
                        onChange={(event) =>
                          updateTier(index, {
                            rate:
                              event.target.value === ""
                                ? 0
                                : Number(event.target.value),
                          })
                        }
                        className="h-9 pr-7 text-sm"
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        %
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeBand(index)}
                    disabled={tiers.length <= 1}
                    aria-label={`Remove band ${index + 1}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 sm:justify-self-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={addBand}
          disabled={tiers.length >= MAX_FLIGHT_MARKUP_TIERS}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-[#002a62]/30 hover:text-[#002a62] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Add fare band
        </button>

        {!validation.ok && (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {validation.error}
          </p>
        )}
      </section>

      {validation.ok && previews.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Client price preview
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {previews.map((preview) => (
              <div
                key={preview.fare}
                className="rounded-xl bg-[#f5f7fb] px-4 py-3"
              >
                <p className="text-[11px] text-muted-foreground">
                  Airline fare {fmtMoney(preview.fare)}
                </p>
                <p className="mt-1 text-lg font-bold text-[#002a62]">
                  {fmtMoney(preview.total)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {preview.rate}% markup added
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            That final price is what the flight portal shows clients. The
            breakdown stays on this page.
          </p>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={saving || !validation.ok}
          className="h-10 rounded-xl bg-[#ff8912] px-5 text-sm font-semibold text-[#0b1b33] shadow-md shadow-[#ff8912]/25 hover:bg-[#f07c05]"
        >
          {saving ? "Saving…" : "Save markup rules"}
        </Button>
        {saved && (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-green-700">
            <Check className="h-4 w-4" />
            Saved — the flight portal will use these rules on its next load.
          </span>
        )}
        {error && (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700">
            <AlertCircle className="h-4 w-4" />
            {error}
          </span>
        )}
      </div>
    </form>
  );
}
