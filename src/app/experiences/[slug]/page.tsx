import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExperience } from "@/lib/stores/experiences";
import { BadgeCheck, Check, Clock, MapPin, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const experience = await getExperience(slug);
  if (!experience) return { title: "Experience not found" };
  return {
    title: experience.title,
    description: experience.summary || experience.description.slice(0, 150),
  };
}

export default async function ExperiencePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const experience = await getExperience(slug);
  if (!experience) notFound();

  return (
    <>
      <section className="relative bg-gradient-to-br from-[#002a62] via-[#002a62]/95 to-[#1a3a5c] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Link href="/experiences" className="text-sm text-white/70 hover:text-white">
            ← All experiences
          </Link>
          <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-[#ff8912]">
            {experience.region || experience.country}
          </p>
          <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">{experience.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
            {experience.verified && (
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-[#ff8912]" /> Verified host
              </span>
            )}
            {experience.duration && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" /> {experience.duration}
              </span>
            )}
            {experience.community && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> Hosted by {experience.community}
              </span>
            )}
            {experience.capacity > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" /> Up to {experience.capacity} guests
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto grid max-w-4xl gap-10 px-4 sm:px-6 lg:grid-cols-[2fr_1fr] lg:px-8">
          <div>
            {experience.image && (
              <div className="relative mb-6 h-64 overflow-hidden rounded-2xl">
                <Image src={experience.image} alt={experience.title} fill className="object-cover" />
              </div>
            )}
            <p className="text-lg text-slate-700">{experience.summary}</p>
            {experience.description && (
              <div className="mt-4 space-y-3 whitespace-pre-line text-slate-600">
                {experience.description}
              </div>
            )}
            {experience.includes.length > 0 && (
              <div className="mt-8">
                <h2 className="text-lg font-semibold text-[#002a62]">What&apos;s included</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {experience.includes.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8912]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 p-6 shadow-sm">
            <p className="text-2xl font-bold text-[#002a62]">
              {experience.currency} {experience.pricePerPerson.toFixed(2)}
              <span className="text-sm font-normal text-slate-500"> / person</span>
            </p>
            {experience.communityShare > 0 && (
              <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                {experience.communityShare}% of this goes directly to {experience.community || "the host community"}
              </p>
            )}
            <Link
              href={`/book?experience=${encodeURIComponent(experience.slug)}`}
              className="mt-5 block rounded-xl bg-[#ff8912] px-5 py-3 text-center text-sm font-semibold text-white"
            >
              Enquire about this experience
            </Link>
            <p className="mt-3 text-center text-xs text-slate-500">
              We&apos;ll confirm availability and the host&apos;s requirements.
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}
