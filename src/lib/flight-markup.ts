// Flight pricing markup bands.
//
// The bands apply to the airline fare before markup. They are stored as
// ascending upper limits, with the final band always open-ended so every
// fare has a rate. All money is USD.

export interface FlightMarkupTier {
  upTo: number | null;
  rate: number;
}

export const FLIGHT_MARKUP_SETTING_KEY = "flight_markup_tiers";
export const MAX_FLIGHT_MARKUP_TIERS = 8;
export const MAX_FLIGHT_MARKUP_RATE = 500;

export const DEFAULT_FLIGHT_MARKUP_TIERS: FlightMarkupTier[] = [
  { upTo: 1000, rate: 20 },
  { upTo: 3999, rate: 15 },
  { upTo: null, rate: 10 },
];

export function cloneDefaultFlightMarkupTiers(): FlightMarkupTier[] {
  return DEFAULT_FLIGHT_MARKUP_TIERS.map((tier) => ({ ...tier }));
}

/** Returns the markup percentage for an airline fare (before markup). */
export function getFlightMarkupRate(
  fare: number,
  tiers: FlightMarkupTier[]
): number {
  if (!Number.isFinite(fare)) return 0;
  for (const tier of tiers) {
    if (tier.upTo === null || fare <= tier.upTo) return tier.rate;
  }
  return tiers[tiers.length - 1]?.rate ?? 0;
}

export function applyFlightMarkup(
  fare: number,
  tiers: FlightMarkupTier[]
): { rate: number; premium: number; total: number } {
  const rate = getFlightMarkupRate(fare, tiers);
  const premium = (fare * rate) / 100;
  return { rate, premium, total: fare + premium };
}

export type FlightMarkupValidation =
  | { ok: true; tiers: FlightMarkupTier[] }
  | { ok: false; error: string };

/**
 * Validates and normalises a submitted set of bands. The final band is
 * always open-ended; the upper limits of the earlier bands must be unique,
 * positive whole dollars and strictly ascending.
 */
export function validateFlightMarkupTiers(
  input: unknown
): FlightMarkupValidation {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, error: "Add at least one markup band." };
  }
  if (input.length > MAX_FLIGHT_MARKUP_TIERS) {
    return {
      ok: false,
      error: `Use at most ${MAX_FLIGHT_MARKUP_TIERS} markup bands.`,
    };
  }

  const tiers: FlightMarkupTier[] = [];
  let previousLimit = 0;

  for (let index = 0; index < input.length; index++) {
    const raw = input[index] as Partial<FlightMarkupTier> | null;
    const rate = Number(raw?.rate);

    if (
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > MAX_FLIGHT_MARKUP_RATE
    ) {
      return {
        ok: false,
        error: `Band ${index + 1} needs a markup between 0% and ${MAX_FLIGHT_MARKUP_RATE}%.`,
      };
    }

    const roundedRate = Math.round(rate * 100) / 100;
    const isLast = index === input.length - 1;

    if (isLast) {
      tiers.push({ upTo: null, rate: roundedRate });
      continue;
    }

    const upTo = Number(raw?.upTo);
    if (!Number.isFinite(upTo) || !Number.isInteger(upTo) || upTo < 1) {
      return {
        ok: false,
        error: `Band ${index + 1} needs a whole-dollar upper limit above $0.`,
      };
    }
    if (upTo <= previousLimit) {
      return {
        ok: false,
        error: "Each upper limit must be higher than the band before it.",
      };
    }

    tiers.push({ upTo, rate: roundedRate });
    previousLimit = upTo;
  }

  return { ok: true, tiers };
}
