// Shape and factories for the itinerary editor's form state.
import type { ItinerarySection } from "@/lib/itinerary/pdf";
//
// Deliberately NOT in the "use client" component: server components build the
// initial state, and a server component cannot call a function exported from a
// client module (it throws at render time).
export interface FlightForm {
  airline: string;
  flight: string;
  cabin: string;
  fromCity: string;
  fromCode: string;
  fromAirport: string;
  toCity: string;
  toCode: string;
  toAirport: string;
  date: string;
  dep: string;
  arr: string;
  checkIn: string;
  checkInNote: string;
}

export interface GroupForm {
  heading: string;
  note: string;
  flights: FlightForm[];
}

export interface SectionForm {
  label: string;
  title: string;
  info: { label: string; value: string }[];
  groups: GroupForm[];
}

export interface ItineraryFormState {
  id?: string;
  token?: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  title: string;
  subtitle: string;
  status: string;
  closingNote: string;
  published: boolean;
  sections: SectionForm[];
}

export const STATUSES = ["draft", "sent", "confirmed", "travelled", "cancelled"];

export const DEFAULT_CLOSING_NOTE =
  "Arrival times allow 3 hours for international departures and 2 hours for regional departures — " +
  "check-in counters close before departure. Baggage allowances are as per your ticket. All times are local.";

export function emptyFlight(): FlightForm {
  return {
    airline: "",
    flight: "",
    cabin: "Economy",
    fromCity: "",
    fromCode: "",
    fromAirport: "",
    toCity: "",
    toCode: "",
    toAirport: "",
    date: "",
    dep: "",
    arr: "",
    checkIn: "",
    checkInNote: "",
  };
}

export function emptyGroup(): GroupForm {
  return { heading: "", note: "", flights: [emptyFlight()] };
}

export function emptySection(index: number): SectionForm {
  return { label: `Section ${index + 1}`, title: "", info: [], groups: [emptyGroup()] };
}

export function newItineraryState(): ItineraryFormState {
  return {
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    title: "Travel Itinerary",
    subtitle: "Travel Itinerary",
    status: "draft",
    closingNote: DEFAULT_CLOSING_NOTE,
    published: false,
    sections: [emptySection(0)],
  };
}

/** Turn stored (or extracted) sections into editor state. */
export function sectionsToFormState(sections: ItinerarySection[]): SectionForm[] {
  return sections.map((s, si) => ({
    label: s.label ?? `Section ${si + 1}`,
    title: s.title ?? "",
    info: s.info ?? [],
    groups:
      s.groups && s.groups.length
        ? s.groups.map((g) => ({
            heading: g.heading ?? "",
            note: g.note ?? "",
            flights: (g.flights ?? []).map((f) => ({
              airline: f.airline,
              flight: f.flight,
              cabin: f.cabin ?? "Economy",
              fromCity: f.from.city,
              fromCode: f.from.code,
              fromAirport: f.from.airport,
              toCity: f.to.city,
              toCode: f.to.code,
              toAirport: f.to.airport,
              date: f.date,
              dep: f.dep,
              arr: f.arr,
              checkIn: f.checkIn ?? "",
              checkInNote: f.checkInNote ?? "",
            })),
          }))
        : [emptyGroup()],
  }));
}

/** True when the editor holds at least one real flight. */
export function hasFlights(state: ItineraryFormState): boolean {
  return state.sections.some((s) =>
    s.groups.some((g) => g.flights.some((f) => f.airline || f.flight || f.fromCode || f.toCode))
  );
}
