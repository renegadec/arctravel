import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { adminGetExperience } from "@/lib/stores/experiences";
import ExperienceForm from "@/components/staff/ExperienceForm";
import type { ExperienceFormState } from "@/lib/experiences/form-state";

export const dynamic = "force-dynamic";

export default async function EditExperiencePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const experience = await adminGetExperience(id);
  if (!experience) notFound();

  const initial: ExperienceFormState = {
    id: experience.id,
    title: experience.title,
    slug: experience.slug,
    category: experience.category,
    region: experience.region,
    country: experience.country,
    community: experience.community,
    summary: experience.summary,
    description: experience.description,
    duration: experience.duration,
    pricePerPerson: String(experience.pricePerPerson),
    currency: experience.currency,
    communityShare: String(experience.communityShare),
    capacity: String(experience.capacity),
    includes: experience.includes,
    image: experience.image,
    verified: experience.verified,
    published: experience.published,
    sortOrder: String(experience.sortOrder),
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/staff/dashboard/experiences"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Experiences
        </Link>
        <h1 className="mt-2 text-xl font-bold text-[#002a62]">{experience.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {experience.region || experience.country} · {experience.published ? "published" : "hidden"}
        </p>
      </div>
      <ExperienceForm initial={initial} />
    </div>
  );
}
