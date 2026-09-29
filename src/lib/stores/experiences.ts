// Community tourism experiences — village stays, craft workshops, guided
// cultural walks. DB-backed with an empty-list fallback so public pages render
// while the database is unavailable.
import { queryRows, queryOne, runQuery } from "@/lib/db";
import { cached, invalidateAll } from "@/lib/cache";
import { slugify } from "@/lib/stores/cars";

export const EXPERIENCE_CATEGORIES = ["stay", "workshop", "walk", "meal", "performance", "experience"] as const;
export type ExperienceCategory = (typeof EXPERIENCE_CATEGORIES)[number];

export interface Experience {
  id: string;
  slug: string;
  title: string;
  category: ExperienceCategory;
  region: string;
  country: string;
  community: string;
  summary: string;
  description: string;
  duration: string;
  pricePerPerson: number;
  currency: string;
  /** Percentage of the price that goes to the host community. */
  communityShare: number;
  capacity: number;
  includes: string[];
  image: string;
  gallery: string[];
  verified: boolean;
  published: boolean;
  sortOrder: number;
}

interface ExperienceRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  region: string | null;
  country: string;
  community: string | null;
  summary: string | null;
  description: string | null;
  duration: string | null;
  price_per_person: string;
  currency: string;
  community_share: number;
  capacity: number;
  includes: string[] | null;
  image: string | null;
  gallery: string[] | null;
  verified: boolean;
  published: boolean;
  sort_order: number;
}

function rowToExperience(row: ExperienceRow): Experience {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category as ExperienceCategory,
    region: row.region ?? "",
    country: row.country,
    community: row.community ?? "",
    summary: row.summary ?? "",
    description: row.description ?? "",
    duration: row.duration ?? "",
    pricePerPerson: Number(row.price_per_person ?? 0),
    currency: row.currency,
    communityShare: row.community_share ?? 0,
    capacity: row.capacity ?? 0,
    includes: row.includes ?? [],
    image: row.image ?? "",
    gallery: row.gallery ?? [],
    verified: row.verified,
    published: row.published,
    sortOrder: row.sort_order ?? 0,
  };
}

/** Public listing: published experiences only. Empty array when unconfigured. */
export async function getExperiences(): Promise<Experience[]> {
  return cached("experiences:public", 15_000, async () => {
    const rows = await queryRows<ExperienceRow>(
      "SELECT * FROM experiences WHERE published = TRUE ORDER BY sort_order ASC, title ASC"
    );
    if (!rows) return [];
    return rows.map(rowToExperience);
  });
}

export async function getExperience(slug: string): Promise<Experience | null> {
  const rows = await queryRows<ExperienceRow>(
    "SELECT * FROM experiences WHERE slug = $1 AND published = TRUE",
    [slug]
  );
  if (!rows || !rows[0]) return null;
  return rowToExperience(rows[0]);
}

/** Admin: DB only. Returns null when the DB is unavailable. */
export async function adminListExperiences(): Promise<Experience[] | null> {
  return cached("experiences:list", 15_000, async () => {
    const rows = await queryRows<ExperienceRow>(
      "SELECT * FROM experiences ORDER BY sort_order ASC, title ASC"
    );
    if (!rows) return null;
    return rows.map(rowToExperience);
  });
}

export async function adminGetExperience(id: string): Promise<Experience | null> {
  const row = await queryOne<ExperienceRow>("SELECT * FROM experiences WHERE id = $1", [id]);
  return row ? rowToExperience(row) : null;
}

export function sanitizeExperience(body: Record<string, unknown>): Experience {
  const str = (v: unknown, fallback = "") => (typeof v === "string" ? v.trim() : fallback);
  const arr = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];
  const int = (v: unknown, fallback = 0) => {
    const n = typeof v === "number" ? v : Number.parseInt(String(v ?? ""), 10);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
  };
  const title = str(body.title);
  const category = str(body.category) as ExperienceCategory;
  const share = int(body.communityShare);

  return {
    id: str(body.id) || `exp_${slugify(title)}`,
    slug: str(body.slug) || slugify(title),
    title,
    category: (EXPERIENCE_CATEGORIES as readonly string[]).includes(category)
      ? category
      : "experience",
    region: str(body.region),
    country: str(body.country) || "Zimbabwe",
    community: str(body.community),
    summary: str(body.summary),
    description: str(body.description),
    duration: str(body.duration),
    pricePerPerson: Number.parseFloat(String(body.pricePerPerson ?? "0")) || 0,
    currency: str(body.currency) || "USD",
    communityShare: Math.min(100, share),
    capacity: int(body.capacity),
    includes: arr(body.includes),
    image: str(body.image),
    gallery: arr(body.gallery),
    verified: body.verified === true,
    published: body.published !== false,
    sortOrder: int(body.sortOrder),
  };
}

export async function upsertExperience(input: Experience): Promise<boolean> {
  const ok = await runQuery(
    `INSERT INTO experiences
       (id, slug, title, category, region, country, community, summary, description, duration,
        price_per_person, currency, community_share, capacity, includes, image, gallery,
        verified, published, sort_order)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
     ON CONFLICT (id) DO UPDATE SET
       slug=EXCLUDED.slug, title=EXCLUDED.title, category=EXCLUDED.category, region=EXCLUDED.region,
       country=EXCLUDED.country, community=EXCLUDED.community, summary=EXCLUDED.summary,
       description=EXCLUDED.description, duration=EXCLUDED.duration,
       price_per_person=EXCLUDED.price_per_person, currency=EXCLUDED.currency,
       community_share=EXCLUDED.community_share, capacity=EXCLUDED.capacity,
       includes=EXCLUDED.includes, image=EXCLUDED.image, gallery=EXCLUDED.gallery,
       verified=EXCLUDED.verified, published=EXCLUDED.published, sort_order=EXCLUDED.sort_order,
       updated_at=now()`,
    [
      input.id,
      input.slug,
      input.title,
      input.category,
      input.region || null,
      input.country,
      input.community || null,
      input.summary || null,
      input.description || null,
      input.duration || null,
      input.pricePerPerson,
      input.currency,
      input.communityShare,
      input.capacity,
      JSON.stringify(input.includes),
      input.image || null,
      JSON.stringify(input.gallery),
      input.verified,
      input.published,
      input.sortOrder,
    ]
  );
  if (ok) invalidateAll();
  return ok;
}

export async function deleteExperience(id: string): Promise<boolean> {
  const ok = await runQuery("DELETE FROM experiences WHERE id = $1", [id]);
  if (ok) invalidateAll();
  return ok;
}
