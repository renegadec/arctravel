// Postgres schema for the content-management tables.
// Run via POST /api/admin/migrate (idempotent).

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS cars (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER,
  price_per_day INTEGER NOT NULL DEFAULT 0,
  included_km_per_day INTEGER NOT NULL DEFAULT 0,
  color TEXT,
  color_hex TEXT,
  category TEXT NOT NULL DEFAULT 'Sedan',
  seats INTEGER NOT NULL DEFAULT 5,
  transmission TEXT NOT NULL DEFAULT 'Automatic',
  fuel TEXT NOT NULL DEFAULT 'Petrol',
  image TEXT NOT NULL DEFAULT '',
  popular BOOLEAN NOT NULL DEFAULT FALSE,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS destinations (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT,
  region TEXT NOT NULL DEFAULT 'domestic',
  short_description TEXT,
  image TEXT,
  location TEXT,
  tagline TEXT,
  description TEXT,
  hero_image TEXT,
  book_url TEXT,
  facts JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  tips JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_packages JSONB NOT NULL DEFAULT '[]'::jsonb,
  cta_title TEXT,
  cta_text TEXT,
  cta_button TEXT,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS visas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'visa-required',
  visa_category TEXT,
  max_stay TEXT,
  processing_time TEXT,
  visa_fee TEXT,
  service_fee TEXT,
  requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  region TEXT NOT NULL DEFAULT 'Africa',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS itineraries (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  client_name TEXT NOT NULL,
  client_email TEXT,
  client_phone TEXT,
  title TEXT,
  subtitle TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  closing_note TEXT,
  currency TEXT NOT NULL DEFAULT 'USD',
  total_amount NUMERIC(12,2),
  created_by TEXT,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Dates and times are stored as TEXT on purpose: itineraries are local-time
-- documents, and timestamptz conversion silently shifts them across zones.
CREATE TABLE IF NOT EXISTS itinerary_segments (
  id TEXT PRIMARY KEY,
  itinerary_id TEXT NOT NULL REFERENCES itineraries(id) ON DELETE CASCADE,
  section_label TEXT,
  section_title TEXT,
  group_heading TEXT,
  kind TEXT NOT NULL DEFAULT 'flight',
  airline TEXT,
  flight_number TEXT,
  cabin TEXT,
  duration TEXT,
  from_city TEXT,
  from_code TEXT,
  from_airport TEXT,
  to_city TEXT,
  to_code TEXT,
  to_airport TEXT,
  depart_date TEXT,
  depart_time TEXT,
  arrive_time TEXT,
  check_in_time TEXT,
  check_in_note TEXT,
  baggage TEXT,
  booking_ref TEXT,
  ticket_number TEXT,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS itinerary_segments_order_idx
  ON itinerary_segments (itinerary_id, sort_order);

-- Deposit requests against an itinerary. The client pays offline (bank or
-- EcoCash) quoting the reference; staff mark it paid. provider / provider_ref
-- are the seam for an automated gateway (e.g. Paynow) later.
CREATE TABLE IF NOT EXISTS itinerary_payments (
  id TEXT PRIMARY KEY,
  itinerary_id TEXT NOT NULL REFERENCES itineraries(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'deposit',
  label TEXT,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'requested',
  method TEXT,
  reference TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'manual',
  provider_ref TEXT,
  note TEXT,
  due_date TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS itinerary_payments_itinerary_idx
  ON itinerary_payments (itinerary_id, requested_at);

-- Community tourism experiences: village stays, craft workshops, guided
-- cultural walks. community_share records the percentage that goes back to the
-- host community - transparency is part of the product.
CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'experience',
  region TEXT,
  country TEXT NOT NULL DEFAULT 'Zimbabwe',
  community TEXT,
  summary TEXT,
  description TEXT,
  duration TEXT,
  price_per_person NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  community_share INTEGER NOT NULL DEFAULT 0,
  capacity INTEGER NOT NULL DEFAULT 0,
  includes JSONB NOT NULL DEFAULT '[]'::jsonb,
  image TEXT,
  gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS experiences_region_idx ON experiences (region, sort_order);
`;
