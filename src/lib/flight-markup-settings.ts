import {
  cloneDefaultFlightMarkupTiers,
  FLIGHT_MARKUP_SETTING_KEY,
  validateFlightMarkupTiers,
  type FlightMarkupTier,
} from "@/lib/flight-markup";
import { ensureSettingsTable, getSetting, setSetting } from "@/lib/settings";

/** Reads the saved markup bands, falling back to the built-in defaults. */
export async function getFlightMarkupTiers(): Promise<FlightMarkupTier[]> {
  await ensureSettingsTable();
  const raw = await getSetting(FLIGHT_MARKUP_SETTING_KEY);
  if (!raw) return cloneDefaultFlightMarkupTiers();

  try {
    const parsed = validateFlightMarkupTiers(JSON.parse(raw));
    if (parsed.ok) return parsed.tiers;
  } catch {
    // Corrupt/incomplete setting — keep the portal working with defaults.
  }
  return cloneDefaultFlightMarkupTiers();
}

export async function saveFlightMarkupTiers(
  tiers: FlightMarkupTier[]
): Promise<boolean> {
  await ensureSettingsTable();
  return setSetting(FLIGHT_MARKUP_SETTING_KEY, JSON.stringify(tiers));
}
