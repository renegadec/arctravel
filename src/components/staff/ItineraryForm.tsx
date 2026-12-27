"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, PairsEditor } from "@/components/staff/form-fields";
import { Plus, Trash2, ArrowUp, ArrowDown, ExternalLink, Loader2 } from "lucide-react";

import {
  type FlightForm,
  type GroupForm,
  type SectionForm,
  type ItineraryFormState,
  STATUSES,
  emptyFlight,
  emptyGroup,
  emptySection,
  sectionsToFormState,
  hasFlights,
} from "@/lib/itinerary/form-state";
import type { ItinerarySection } from "@/lib/itinerary/pdf";

export type { FlightForm, GroupForm, SectionForm, ItineraryFormState };

/** API payload: drop empties, nest the places, keep sections ordered. */
function toPayload(state: ItineraryFormState) {
  return {
    clientName: state.clientName,
    clientEmail: state.clientEmail,
    clientPhone: state.clientPhone,
    title: state.title,
    subtitle: state.subtitle,
    status: state.status,
    closingNote: state.closingNote,
    published: state.published,
    sections: state.sections.map((s, si) => ({
      label: s.label || `Section ${si + 1}`,
      title: s.title,
      info: s.info.filter((p) => p.label || p.value),
      groups: s.groups.map((g) => ({
        heading: g.heading || undefined,
        note: g.note || undefined,
        flights: g.flights
          .filter((f) => f.airline || f.flight || f.fromCode || f.toCode)
          .map((f) => ({
            airline: f.airline,
            flight: f.flight,
            cabin: f.cabin || undefined,
            from: { city: f.fromCity, code: f.fromCode, airport: f.fromAirport },
            to: { city: f.toCity, code: f.toCode, airport: f.toAirport },
            date: f.date,
            dep: f.dep,
            arr: f.arr,
            checkIn: f.checkIn || undefined,
            checkInNote: f.checkInNote || undefined,
          })),
      })),
    })),
  };
}

const cell = "grid gap-2 sm:grid-cols-2";

export default function ItineraryForm({ initial }: { initial: ItineraryFormState }) {
  const router = useRouter();
  const [state, setState] = useState<ItineraryFormState>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState("");
  const [importErr, setImportErr] = useState("");

  async function handleImport(files: FileList | null) {
    if (!files || !files.length) return;
    setImporting(true);
    setImportMsg("");
    setImportErr("");
    try {
      const fd = new FormData();
      for (const f of Array.from(files)) fd.append("files", f);
      const res = await fetch("/api/admin/itineraries/extract", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setImportErr(data.error || "Extraction failed.");
        setImporting(false);
        return;
      }
      const incoming = sectionsToFormState((data.sections ?? []) as ItinerarySection[]);
      const count = incoming.reduce(
        (n, sec) => n + sec.groups.reduce((m, g) => m + g.flights.length, 0),
        0
      );
      // Replace a blank document; append when the editor already has flights.
      setState((prev) => ({
        ...prev,
        sections: hasFlights(prev) ? [...prev.sections, ...incoming] : incoming,
      }));
      const warn =
        Array.isArray(data.warnings) && data.warnings.length ? ` ${data.warnings.join(" ")}` : "";
      setImportMsg(
        `Extracted ${count} flight${count === 1 ? "" : "s"} from ${
          data.sources?.length ?? files.length
        } file(s). Review before saving.${warn}`
      );
    } catch {
      setImportErr("Extraction failed — check your connection.");
    }
    setImporting(false);
  }

  const patch = (p: Partial<ItineraryFormState>) => setState((s) => ({ ...s, ...p }));

  function updateSection(si: number, p: Partial<SectionForm>) {
    setState((s) => {
      const sections = [...s.sections];
      sections[si] = { ...sections[si], ...p };
      return { ...s, sections };
    });
  }
  function updateGroup(si: number, gi: number, p: Partial<GroupForm>) {
    setState((s) => {
      const sections = [...s.sections];
      const groups = [...sections[si].groups];
      groups[gi] = { ...groups[gi], ...p };
      sections[si] = { ...sections[si], groups };
      return { ...s, sections };
    });
  }
  function updateFlight(si: number, gi: number, fi: number, p: Partial<FlightForm>) {
    setState((s) => {
      const sections = [...s.sections];
      const groups = [...sections[si].groups];
      const flights = [...groups[gi].flights];
      flights[fi] = { ...flights[fi], ...p };
      groups[gi] = { ...groups[gi], flights };
      sections[si] = { ...sections[si], groups };
      return { ...s, sections };
    });
  }
  function moveSection(si: number, dir: -1 | 1) {
    setState((s) => {
      const sections = [...s.sections];
      const target = si + dir;
      if (target < 0 || target >= sections.length) return s;
      [sections[si], sections[target]] = [sections[target], sections[si]];
      return { ...s, sections };
    });
  }
  function moveFlight(si: number, gi: number, fi: number, dir: -1 | 1) {
    setState((s) => {
      const sections = [...s.sections];
      const groups = [...sections[si].groups];
      const flights = [...groups[gi].flights];
      const target = fi + dir;
      if (target < 0 || target >= flights.length) return s;
      [flights[fi], flights[target]] = [flights[target], flights[fi]];
      groups[gi] = { ...groups[gi], flights };
      sections[si] = { ...sections[si], groups };
      return { ...s, sections };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!state.clientName.trim()) {
      setError("Client name is required.");
      return;
    }
    setBusy(true);
    try {
      const isEdit = Boolean(state.id);
      const res = await fetch(
        isEdit ? `/api/admin/itineraries/${encodeURIComponent(state.id!)}` : "/api/admin/itineraries",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toPayload(state)),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Save failed.");
        setBusy(false);
        return;
      }
      router.push("/staff/dashboard/itineraries");
      router.refresh();
    } catch {
      setError("Save failed — check your connection.");
      setBusy(false);
    }
  }

  const publicUrl =
    state.token && state.published
      ? `/api/itineraries/${state.token}/pdf`
      : state.token
        ? `/api/itineraries/${state.token}/pdf (publish to share)`
        : "";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-2xl border border-dashed border-[#ff8912]/40 bg-[#ff8912]/5 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Import from supplier PDFs
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Upload the airline ticket PDFs — we draft the flights, check-in times and connection notes
          for you to review.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept="application/pdf"
            multiple
            disabled={importing}
            onChange={(e) => handleImport(e.target.files)}
            className="text-sm"
          />
          {importing && (
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Reading tickets…
            </span>
          )}
        </div>
        {importMsg && <p className="mt-3 text-sm text-emerald-700">{importMsg}</p>}
        {importErr && <p className="mt-3 text-sm text-destructive">{importErr}</p>}
      </section>
      {/* ── client + document ───────────────────────────── */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Client &amp; document
        </h2>
        <div className={cell}>
          <Field label="Client name">
            <Input value={state.clientName} onChange={(e) => patch({ clientName: e.target.value })} />
          </Field>
          <Field label="Client email">
            <Input
              type="email"
              value={state.clientEmail}
              onChange={(e) => patch({ clientEmail: e.target.value })}
            />
          </Field>
          <Field label="Client phone">
            <Input value={state.clientPhone} onChange={(e) => patch({ clientPhone: e.target.value })} />
          </Field>
          <Field label="Status">
            <select
              value={state.status}
              onChange={(e) => patch({ status: e.target.value })}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Document title">
            <Input value={state.title} onChange={(e) => patch({ title: e.target.value })} />
          </Field>
          <Field label="Header subtitle" hint="Shown under the brand name.">
            <Input value={state.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Closing note" hint="Appears at the end of the document.">
            <Textarea
              rows={3}
              value={state.closingNote}
              onChange={(e) => patch({ closingNote: e.target.value })}
            />
          </Field>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={state.published}
            onChange={(e) => patch({ published: e.target.checked })}
            className="h-4 w-4 rounded border-input"
          />
          Published — anyone with the link can view the PDF
        </label>
        {publicUrl && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ExternalLink className="h-3.5 w-3.5" />
            <a href={publicUrl.split(" ")[0]} target="_blank" rel="noreferrer" className="underline">
              {publicUrl}
            </a>
          </p>
        )}
      </section>

      {/* ── sections ────────────────────────────────────── */}
      {state.sections.map((section, si) => (
        <section key={si} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Section {si + 1}
            </h2>
            <div className="flex items-center gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => moveSection(si, -1)}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => moveSection(si, 1)}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setState((s) => ({ ...s, sections: s.sections.filter((_, i) => i !== si) }))
                }
                disabled={state.sections.length === 1}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className={cell}>
            <Field label="Section label" hint="e.g. Section 1">
              <Input
                value={section.label}
                onChange={(e) => updateSection(si, { label: e.target.value })}
              />
            </Field>
            <Field label="Section title" hint="e.g. Outbound — Harare to Accra">
              <Input
                value={section.title}
                onChange={(e) => updateSection(si, { title: e.target.value })}
              />
            </Field>
          </div>

          <div className="mt-4">
            <Field label="Info fields" hint="Shown as columns under the section title.">
              <PairsEditor
                value={section.info}
                onChange={(info) => updateSection(si, { info })}
                labelA="Label"
                labelB="Value"
                addLabel="Add info field"
              />
            </Field>
          </div>

          {/* groups */}
          <div className="mt-6 space-y-4">
            {section.groups.map((group, gi) => (
              <div key={gi} className="rounded-xl border border-dashed border-border bg-muted/30 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Group {gi + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      updateSection(si, { groups: section.groups.filter((_, i) => i !== gi) })
                    }
                    disabled={section.groups.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <Field label="Group heading" hint="e.g. Harare to Johannesburg">
                  <Input
                    value={group.heading}
                    onChange={(e) => updateGroup(si, gi, { heading: e.target.value })}
                  />
                </Field>

                <div className="mt-4 space-y-3">
                  {group.flights.map((f, fi) => (
                    <div key={fi} className="rounded-lg border border-border bg-card p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">
                          Flight {fi + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => moveFlight(si, gi, fi, -1)}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => moveFlight(si, gi, fi, 1)}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              updateGroup(si, gi, {
                                flights: group.flights.filter((_, i) => i !== fi),
                              })
                            }
                            disabled={group.flights.length === 1}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        <Field label="Airline">
                          <Input
                            value={f.airline}
                            onChange={(e) => updateFlight(si, gi, fi, { airline: e.target.value })}
                          />
                        </Field>
                        <Field label="Flight number">
                          <Input
                            value={f.flight}
                            onChange={(e) => updateFlight(si, gi, fi, { flight: e.target.value })}
                          />
                        </Field>
                        <Field label="Cabin / duration" hint="e.g. Economy · 6h 5m">
                          <Input
                            value={f.cabin}
                            onChange={(e) => updateFlight(si, gi, fi, { cabin: e.target.value })}
                          />
                        </Field>
                        <Field label="Date" hint="Local date, e.g. Tue 27 Oct 2026">
                          <Input
                            value={f.date}
                            onChange={(e) => updateFlight(si, gi, fi, { date: e.target.value })}
                          />
                        </Field>
                      </div>

                      <div className="mt-2 grid gap-2 sm:grid-cols-3">
                        <Field label="From city">
                          <Input
                            value={f.fromCity}
                            onChange={(e) => updateFlight(si, gi, fi, { fromCity: e.target.value })}
                          />
                        </Field>
                        <Field label="Code">
                          <Input
                            value={f.fromCode}
                            onChange={(e) => updateFlight(si, gi, fi, { fromCode: e.target.value })}
                          />
                        </Field>
                        <Field label="Airport">
                          <Input
                            value={f.fromAirport}
                            onChange={(e) => updateFlight(si, gi, fi, { fromAirport: e.target.value })}
                          />
                        </Field>
                        <Field label="To city">
                          <Input
                            value={f.toCity}
                            onChange={(e) => updateFlight(si, gi, fi, { toCity: e.target.value })}
                          />
                        </Field>
                        <Field label="Code">
                          <Input
                            value={f.toCode}
                            onChange={(e) => updateFlight(si, gi, fi, { toCode: e.target.value })}
                          />
                        </Field>
                        <Field label="Airport">
                          <Input
                            value={f.toAirport}
                            onChange={(e) => updateFlight(si, gi, fi, { toAirport: e.target.value })}
                          />
                        </Field>
                      </div>

                      <div className="mt-2 grid gap-2 sm:grid-cols-4">
                        <Field label="Departs">
                          <Input
                            value={f.dep}
                            onChange={(e) => updateFlight(si, gi, fi, { dep: e.target.value })}
                          />
                        </Field>
                        <Field label="Arrives">
                          <Input
                            value={f.arr}
                            onChange={(e) => updateFlight(si, gi, fi, { arr: e.target.value })}
                          />
                        </Field>
                        <Field label="Be at airport by">
                          <Input
                            value={f.checkIn}
                            onChange={(e) => updateFlight(si, gi, fi, { checkIn: e.target.value })}
                          />
                        </Field>
                        <Field label="Check-in note">
                          <Input
                            value={f.checkInNote}
                            onChange={(e) => updateFlight(si, gi, fi, { checkInNote: e.target.value })}
                          />
                        </Field>
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      updateGroup(si, gi, { flights: [...group.flights, emptyFlight()] })
                    }
                  >
                    <Plus className="h-4 w-4" /> Add flight
                  </Button>
                </div>

                <div className="mt-4">
                  <Field label="Group note" hint="Connections, baggage, warnings.">
                    <Textarea
                      rows={2}
                      value={group.note}
                      onChange={(e) => updateGroup(si, gi, { note: e.target.value })}
                    />
                  </Field>
                </div>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updateSection(si, { groups: [...section.groups, emptyGroup()] })}
            >
              <Plus className="h-4 w-4" /> Add group
            </Button>
          </div>
        </section>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={() =>
          setState((s) => ({ ...s, sections: [...s.sections, emptySection(s.sections.length)] }))
        }
      >
        <Plus className="h-4 w-4" /> Add section
      </Button>

      {error && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : state.id ? "Save changes" : "Create itinerary"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push("/staff/dashboard/itineraries")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
