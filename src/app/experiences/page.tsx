import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getExperiences } from "@/lib/stores/experiences";
import { BadgeCheck, Clock, MapPin, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Local Experiences",
  description:
    "Stay with a host family, learn a craft, walk with a local guide — community tourism experiences across Zimbabwe and Southern Africa.",
};

const CATEGORY_LABEL: Record<string, string> = {
  stay: "Village stay",
  workshop: "Craft workshop",
  walk: "Guided walk",
  meal: "Meal with a family",
  performance: "Music & performance",
  experience: "Experience",
};

export default async function ExperiencesPage() {
  const experiences = await getExperiences();

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#002a62] via-[#002a62]/95 to-[#1a3a5c] py-20 sm:py-24">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm text-white/85">
              <MapPin className="h-3.5 w-3.5" />
              Meet the makers
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Local Experiences
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-lg text-white/70">
              Real places, real hosts. Every experience is vetted, and a published share of
              what you pay goes directly to the community that hosts you.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {experiences.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <h2 className="text-lg font-semibold text-[#002a62]">
                We&apos;re curating our first experiences
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                We&apos;re working with communities in Binga, Matobo and around Victoria Falls.
                Tell us where you&apos;re going and we&apos;ll arrange something authentic for you.
              </p>
              <Link
                href="/contact"
                className="mt-5 inline-block rounded-xl bg-[#ff8912] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Talk to us
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {experiences.map((exp) => (
                <Link
                  key={exp.id}
                  href={`/experiences/${exp.slug}`}
                  className="group overflow-hidden rounded-2xl border border-slate-200 shadow-sm transition-shadow hover:shadow-lg"
                >
                  <div className="relative h-48 bg-gradient-to-br from-[#002a62] to-[#1a3a5c]">
                    {exp.image ? (
                      <Image
                        src={exp.image}
                        alt={exp.title}
                        fill
                        className="object-cover transition-transform group-hover:scale-105"
                      />
                    ) : null}
                    {exp.verified && (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#002a62]">
                        <BadgeCheck className="h-3.5 w-3.5 text-[#ff8912]" /> Verified
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#ff8912]">
                      {CATEGORY_LABEL[exp.category] ?? "Experience"}
                      {exp.region ? ` · ${exp.region}` : ""}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-[#002a62]">{exp.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{exp.summary}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      {exp.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {exp.duration}
                        </span>
                      )}
                      {exp.capacity > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" /> max {exp.capacity}
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#002a62]">
                        {exp.currency} {exp.pricePerPerson.toFixed(2)}
                        <span className="font-normal text-slate-500"> / person</span>
                      </p>
                      {exp.communityShare > 0 && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          {exp.communityShare}% to the community
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
