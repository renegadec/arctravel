"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, StringListEditor } from "@/components/staff/form-fields";
import ImageUploader from "@/components/staff/ImageUploader";

import {
  EXPERIENCE_CATEGORIES,
  type ExperienceFormState,
} from "@/lib/experiences/form-state";

export type { ExperienceFormState };

export default function ExperienceForm({ initial }: { initial: ExperienceFormState }) {
  const router = useRouter();
  const [state, setState] = useState<ExperienceFormState>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const patch = (p: Partial<ExperienceFormState>) => setState((s) => ({ ...s, ...p }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!state.title.trim()) {
      setError("A title is required.");
      return;
    }
    setBusy(true);
    try {
      const isEdit = Boolean(state.id);
      const res = await fetch(
        isEdit
          ? `/api/admin/experiences/${encodeURIComponent(state.id!)}`
          : "/api/admin/experiences",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...state,
            pricePerPerson: Number.parseFloat(state.pricePerPerson) || 0,
            communityShare: Number.parseInt(state.communityShare, 10) || 0,
            capacity: Number.parseInt(state.capacity, 10) || 0,
            sortOrder: Number.parseInt(state.sortOrder, 10) || 0,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Save failed.");
        setBusy(false);
        return;
      }
      router.push("/staff/dashboard/experiences");
      router.refresh();
    } catch {
      setError("Save failed — check your connection.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          The experience
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" className="sm:col-span-2">
            <Input
              value={state.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="Drum with Binga's masters"
            />
          </Field>
          <Field label="Category">
            <select
              value={state.category}
              onChange={(e) => patch({ category: e.target.value })}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              {EXPERIENCE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Region" hint="e.g. Binga, Matobo, Victoria Falls">
            <Input value={state.region} onChange={(e) => patch({ region: e.target.value })} />
          </Field>
          <Field label="Country">
            <Input value={state.country} onChange={(e) => patch({ country: e.target.value })} />
          </Field>
          <Field label="Host community" hint="The group that hosts and is paid">
            <Input
              value={state.community}
              onChange={(e) => patch({ community: e.target.value })}
              placeholder="Binga Women's Craft Collective"
            />
          </Field>
          <Field label="Summary" className="sm:col-span-2" hint="One or two lines for the listing card.">
            <Textarea
              rows={2}
              value={state.summary}
              onChange={(e) => patch({ summary: e.target.value })}
            />
          </Field>
          <Field label="Full description" className="sm:col-span-2">
            <Textarea
              rows={5}
              value={state.description}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Pricing &amp; capacity
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Price per person (${state.currency})`}>
            <Input
              inputMode="decimal"
              value={state.pricePerPerson}
              onChange={(e) => patch({ pricePerPerson: e.target.value })}
              placeholder="0.00"
            />
          </Field>
          <Field label="Currency">
            <Input value={state.currency} onChange={(e) => patch({ currency: e.target.value })} />
          </Field>
          <Field label="Community share (%)" hint="Published to travellers. Agree it with the hosts.">
            <Input
              inputMode="numeric"
              value={state.communityShare}
              onChange={(e) => patch({ communityShare: e.target.value })}
            />
          </Field>
          <Field label="Duration" hint="e.g. 2 nights, 3 hours">
            <Input value={state.duration} onChange={(e) => patch({ duration: e.target.value })} />
          </Field>
          <Field label="Max guests per group" hint="Agreed cap — protects the community.">
            <Input
              inputMode="numeric"
              value={state.capacity}
              onChange={(e) => patch({ capacity: e.target.value })}
            />
          </Field>
          <Field label="Sort order">
            <Input value={state.sortOrder} onChange={(e) => patch({ sortOrder: e.target.value })} />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Presentation
        </h2>
        <ImageUploader
          value={state.image}
          onChange={(url) => patch({ image: url })}
          label="Header image"
          hint="Shown on the listing card and the experience page."
        />
        <div className="mt-4">
          <Field label="What's included">
            <StringListEditor
              value={state.includes}
              onChange={(includes) => patch({ includes })}
              placeholder="e.g. All meals"
              addLabel="Add item"
            />
          </Field>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={state.verified}
            onChange={(e) => patch({ verified: e.target.checked })}
            className="h-4 w-4 rounded border-input"
          />
          Verified — hosts have been vetted and the experience quality-checked
        </label>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={state.published}
            onChange={(e) => patch({ published: e.target.checked })}
            className="h-4 w-4 rounded border-input"
          />
          Published — visible on the website
        </label>
      </section>

      {error && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : state.id ? "Save changes" : "Create experience"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push("/staff/dashboard/experiences")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
