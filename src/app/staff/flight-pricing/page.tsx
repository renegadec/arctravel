"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Image from "next/image";
import {
  Plane,
  ArrowLeftRight,
  ArrowRight,
  ArrowLeft,
  Clock,
  PlaneTakeoff,
  PlaneLanding,
  Luggage,
  Wifi,
  Usb,
  Tv,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  RefreshCw,
  Building2,
  Shuffle,
  ExternalLink,
  Menu,
  X,
  BadgeCheck,
  Headphones,
  Route,
  Minus,
  Plus,
  MapPin,
  CalendarDays,
  Info,
  Share2,
  Download,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  applyFlightMarkup,
  cloneDefaultFlightMarkupTiers,
  type FlightMarkupTier,
} from "@/lib/flight-markup";
import type { FlightQuoteLeg, FlightQuotePayload } from "@/lib/flight-quote";
import {
  FlightQuotePdfError,
  requestFlightQuotePdf,
  saveFlightQuotePdf,
  shareOrSaveFlightQuotePdf,
} from "@/lib/flight-quote-client";

// ─── Types ───────────────────────────────────────────────

interface Airport {
  code: string;
  name: string;
  city: string;
  country: string;
}

interface FlightSegment {
  departure_airport: { name: string; id: string; time: string };
  arrival_airport: { name: string; id: string; time: string };
  duration: number;
  airline: string;
  airline_logo: string;
  flight_number: string;
  travel_class: string;
  extensions?: string[];
  airplane?: string;
  legroom?: string;
  overnight?: boolean;
  often_delayed_by_over_30_min?: boolean;
  ticket_also_sold_by?: string[];
}

interface Layover {
  duration: number;
  name: string;
  id: string;
  overnight?: boolean;
}

interface FlightItinerary {
  flights: FlightSegment[];
  layovers: Layover[];
  total_duration: number;
  price?: number;
  type: string;
  airline_logo: string;
  departure_token?: string;
  carbon_emissions?: {
    this_flight: number;
    typical_for_this_route: number;
    difference_percent: number;
  };
  return_flights?: {
    flights: FlightSegment[];
    layovers: Layover[];
    total_duration: number;
  };
}

type FlightSortOption = "best" | "fastest" | "cheapest";
type CabinClass = "business" | "economy";

const CABIN_CLASS_OPTIONS: { value: CabinClass; label: string }[] = [
  { value: "economy", label: "Economy" },
  { value: "business", label: "Business" },
];

const MAX_PASSENGERS = 9;

interface BookingOption {
  book_with: string;
  price?: number;
  option_title: string;
  extensions: string[];
  baggage_prices: string[];
  booking_url: string | null;
  post_data: string | null;
  airline?: unknown;
  airline_logos: string[];
}

interface SelectedFlightLeg {
  departure_id: string;
  arrival_id: string;
  flight_number: string;
  date: string;
}

interface LegResults {
  label: string;
  departureCode: string;
  arrivalCode: string;
  date: string;
  best: FlightItinerary[];
  other: FlightItinerary[];
  loading: boolean;
  error: string | null;
  booking_token?: string | null;
}

// ─── Common Airports ─────────────────────────────────────

const COMMON_AIRPORTS: Airport[] = [
  { code: "HRE", name: "Robert Gabriel Mugabe International", city: "Harare", country: "Zimbabwe" },
  { code: "VFA", name: "Victoria Falls International", city: "Victoria Falls", country: "Zimbabwe" },
  { code: "BUQ", name: "Joshua Mqabuko Nkomo International", city: "Bulawayo", country: "Zimbabwe" },
  { code: "JNB", name: "O.R. Tambo International", city: "Johannesburg", country: "South Africa" },
  { code: "CPT", name: "Cape Town International", city: "Cape Town", country: "South Africa" },
  { code: "DUR", name: "King Shaka International", city: "Durban", country: "South Africa" },
  { code: "NBO", name: "Jomo Kenyatta International", city: "Nairobi", country: "Kenya" },
  { code: "DAR", name: "Julius Nyerere International", city: "Dar es Salaam", country: "Tanzania" },
  { code: "ZNZ", name: "Abeid Amani Karume International", city: "Zanzibar", country: "Tanzania" },
  { code: "ADD", name: "Bole International", city: "Addis Ababa", country: "Ethiopia" },
  { code: "LUN", name: "Kenneth Kaunda International", city: "Lusaka", country: "Zambia" },
  { code: "GBE", name: "Sir Seretse Khama International", city: "Gaborone", country: "Botswana" },
  { code: "MBA", name: "Moi International", city: "Mombasa", country: "Kenya" },
  { code: "MRU", name: "Sir Seewoosagur Ramgoolam International", city: "Mauritius", country: "Mauritius" },
  { code: "SEZ", name: "Seychelles International", city: "Mahe", country: "Seychelles" },
  { code: "DXB", name: "Dubai International", city: "Dubai", country: "UAE" },
  { code: "DOH", name: "Hamad International", city: "Doha", country: "Qatar" },
  { code: "AUH", name: "Zayed International", city: "Abu Dhabi", country: "UAE" },
  { code: "LHR", name: "Heathrow", city: "London", country: "United Kingdom" },
  { code: "LGW", name: "Gatwick", city: "London", country: "United Kingdom" },
  { code: "CDG", name: "Charles de Gaulle", city: "Paris", country: "France" },
  { code: "AMS", name: "Schiphol", city: "Amsterdam", country: "Netherlands" },
  { code: "FRA", name: "Frankfurt am Main", city: "Frankfurt", country: "Germany" },
  { code: "IST", name: "Istanbul", city: "Istanbul", country: "Turkey" },
  { code: "BKK", name: "Suvarnabhumi", city: "Bangkok", country: "Thailand" },
  { code: "SIN", name: "Changi", city: "Singapore", country: "Singapore" },
  { code: "HKG", name: "Hong Kong International", city: "Hong Kong", country: "China" },
  { code: "PEK", name: "Beijing Capital International", city: "Beijing", country: "China" },
  { code: "NRT", name: "Narita International", city: "Tokyo", country: "Japan" },
  { code: "ICN", name: "Incheon International", city: "Seoul", country: "South Korea" },
  { code: "SYD", name: "Kingsford Smith", city: "Sydney", country: "Australia" },
  { code: "JFK", name: "John F. Kennedy International", city: "New York", country: "United States" },
  { code: "ATL", name: "Hartsfield-Jackson Atlanta", city: "Atlanta", country: "United States" },
];

const POPULAR_ROUTES = [
  {
    code: "VFA",
    city: "Victoria Falls",
    image: "/images/hero/victoria-falls.jpg",
  },
  { code: "CPT", city: "Cape Town", image: "/images/hero/cape-town.jpg" },
  { code: "DXB", city: "Dubai", image: "/images/hero/dubai.jpg" },
  { code: "HWN", city: "Hwange", image: "/images/hero/hwange.jpg" },
];

const PORTAL_FAQS = [
  {
    question: "How do I book a flight?",
    answer:
      "Search your route above and pick a fare. Copy the client-ready quote, send it to your traveller, and we confirm availability, collect the deposit and issue the ticket.",
  },
  {
    question: "Can I change or cancel my ticket?",
    answer:
      "Changes and cancellations depend on the airline's fare rules. We check the conditions and confirm any penalty with you before anything is changed.",
  },
  {
    question: "Do you arrange visas too?",
    answer:
      "Yes. Our team handles visa requirements and applications alongside your flights, so the whole trip stays in one place.",
  },
  {
    question: "Can I pay in instalments?",
    answer:
      "Deposit and instalment plans are available on selected trips. Ask our team before the ticket is issued and we'll confirm what's possible for your fare.",
  },
  {
    question: "How will I receive my ticket and itinerary?",
    answer:
      "We issue your e-ticket and a combined itinerary by email or WhatsApp, and the itinerary can also be shared as a secure online link.",
  },
];

// ─── Helpers ─────────────────────────────────────────────

function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hrs}h ${mins}m`;
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  } catch {
    return iso;
  }
}

function formatTime24(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return iso;
  }
}

function parseIsoDate(iso: string): Date | null {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function formatDateShort(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return date
    .toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    .replace(",", "");
}

function formatDateLong(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateField(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return date
    .toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    .replace(",", "");
}

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function formatMonthLabel(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
}

function getCalendarDays(month: Date): (Date | null)[] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const cells: (Date | null)[] = [];
  for (let index = 0; index < 42; index++) {
    const day = new Date(year, monthIndex, 1 - firstDay.getDay() + index);
    cells.push(day.getMonth() === monthIndex ? day : null);
  }
  return cells;
}

const CALENDAR_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatDateRange(outboundIso: string, returnIso: string): string {
  const outbound = parseIsoDate(outboundIso);
  const returning = parseIsoDate(returnIso);
  if (!outbound || !returning) return `${outboundIso} — ${returnIso}`;

  const short = (date: Date, includeMonth: boolean) =>
    date
      .toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        ...(includeMonth ? { month: "short" } : {}),
      })
      .replace(",", "");
  const sameMonth =
    outbound.getMonth() === returning.getMonth() &&
    outbound.getFullYear() === returning.getFullYear();

  return `${short(outbound, !sameMonth)} — ${short(returning, true)} ${returning.getFullYear()}`;
}

function airportForCode(code: string): Airport | undefined {
  return COMMON_AIRPORTS.find((airport) => airport.code === code.toUpperCase());
}

function airportCity(code: string): string {
  return airportForCode(code)?.city || code;
}

function airportLabel(code: string): string {
  const airport = airportForCode(code);
  return airport ? `${airport.city} (${airport.code})` : code;
}

function cabinClassLabel(cabinClass: CabinClass): string {
  return (
    CABIN_CLASS_OPTIONS.find((option) => option.value === cabinClass)?.label ??
    "Economy"
  );
}

function getTravelClassCode(cabinClass: CabinClass): string {
  return cabinClass === "business" ? "3" : "1";
}

function addPassengerParams(
  params: URLSearchParams,
  adults: string,
  children: string,
  infants: string,
  cabinClass: CabinClass
) {
  if (children && children !== "0") params.set("children", children);
  if (infants && infants !== "0") params.set("infants_on_lap", infants);
  params.set("travel_class", getTravelClassCode(cabinClass));
}

function passengersLabel(
  adults: string,
  children: string,
  infants = "0",
  cabinClass: CabinClass = "economy"
): string {
  const adultCount = Number(adults);
  const childCount = Number(children);
  const infantCount = Number(infants);
  const parts = [
    `${adultCount} adult${adultCount === 1 ? "" : "s"}`,
    ...(childCount > 0
      ? [`${childCount} child${childCount === 1 ? "" : "ren"}`]
      : []),
    ...(infantCount > 0
      ? [`${infantCount} infant${infantCount === 1 ? "" : "s"}`]
      : []),
    cabinClassLabel(cabinClass),
  ];
  return parts.join(" · ");
}

function getTodayISO(): string {
  return toLocalIsoDate(new Date());
}

function getFutureISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalIsoDate(d);
}

function getNextWeekISO(): string {
  return getFutureISO(7);
}

function getTwoWeeksISO(): string {
  return getFutureISO(14);
}

function getExtIcon(ext: string) {
  const lower = ext.toLowerCase();
  if (lower.includes("wifi") || lower.includes("wi-fi")) return <Wifi className="h-3 w-3" />;
  if (lower.includes("power") || lower.includes("usb")) return <Usb className="h-3 w-3" />;
  if (lower.includes("video") || lower.includes("tv") || lower.includes("stream") || lower.includes("entertainment"))
    return <Tv className="h-3 w-3" />;
  if (lower.includes("legroom")) return <Luggage className="h-3 w-3" />;
  return null;
}

function googleFlightsUrl(itinerary: FlightItinerary): string {
  const from = itinerary.flights[0]?.departure_airport.id || "";
  const to = itinerary.flights[itinerary.flights.length - 1]?.arrival_airport.id || "";
  const date = itinerary.flights[0]?.departure_airport.time?.split(" ")[0] || "";
  const q = encodeURIComponent(`Flights from ${from} to ${to} on ${date}`);
  return `https://www.google.com/travel/flights?hl=en&q=${q}`;
}

function itineraryKey(itinerary: FlightItinerary): string {
  const first = itinerary.flights[0];
  return [
    first?.flight_number || "flight",
    first?.departure_airport.time || "",
    itinerary.price ?? 0,
    itinerary.total_duration,
  ].join("-");
}

function itineraryAirlineSignature(itinerary: FlightItinerary): string {
  return Array.from(
    new Set(
      itinerary.flights
        .map((flight) => flight.airline.trim().toLowerCase())
        .filter(Boolean)
    )
  )
    .sort()
    .join("|");
}

async function logoutStaff() {
  await fetch("/api/staff/logout", { method: "POST" }).catch(() => {});
  window.location.href = "/staff/login";
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // The Clipboard API needs a secure context and permission. Fall through
    // to the older copy path so local HTTP development still works.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "0";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

// ─── Main Component ──────────────────────────────────────

export default function FlightPricingTool() {
  // Search state
  const [departureCode, setDepartureCode] = useState("HRE");
  const [arrivalCode, setArrivalCode] = useState("JNB");
  const [outboundDate, setOutboundDate] = useState(getNextWeekISO());
  const [returnDate, setReturnDate] = useState(getTwoWeeksISO());
  const [adults, setAdults] = useState("1");
  const [children, setChildren] = useState("0");
  const [infants, setInfants] = useState("0");
  const [cabinClass, setCabinClass] = useState<CabinClass>("economy");
  const [tripType, setTripType] = useState<"round" | "oneway">("round");
  const [view, setView] = useState<"search" | "results">("search");
  const [sortBy, setSortBy] = useState<"best" | "fastest" | "cheapest">("best");
  const [formError, setFormError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [passengersOpen, setPassengersOpen] = useState(false);
  const passengersRef = useRef<HTMLDivElement>(null);
  const [datePickerField, setDatePickerField] = useState<
    "depart" | "return" | null
  >(null);
  const [dateViewMonth, setDateViewMonth] = useState<Date>(() =>
    getMonthStart(parseIsoDate(getNextWeekISO()) ?? new Date())
  );
  const datePickerRef = useRef<HTMLDivElement>(null);
  const [markupTiers, setMarkupTiers] = useState<FlightMarkupTier[]>(() =>
    cloneDefaultFlightMarkupTiers()
  );

  // Flight search results (one leg for one-way, two legs for round trip)
  const [legs, setLegs] = useState<LegResults[]>([
    { label: "Departure", departureCode: "HRE", arrivalCode: "JNB", date: getNextWeekISO(), best: [], other: [], loading: false, error: null },
  ]);
  const [totalLoading, setTotalLoading] = useState(false);

  // Selected itineraries
  const [selectedOutbound, setSelectedOutbound] = useState<FlightItinerary | null>(null);

  // Return flights for the selected outbound (fetched via its departure_token)
  const [returnResults, setReturnResults] = useState<FlightItinerary[] | null>(null);
  const [returnLoading, setReturnLoading] = useState(false);
  const [returnError, setReturnError] = useState<string | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<FlightItinerary | null>(null);

  // Expanded cards
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [preparedFor, setPreparedFor] = useState("");
  const [quotePdfRequest, setQuotePdfRequest] = useState<{
    id: number;
    key: string;
    mode: "share" | "download";
  } | null>(null);
  const [quotePdfToast, setQuotePdfToast] = useState<{
    kind: "success" | "error";
    message: string;
    id: number;
    key: string;
  } | null>(null);
  const quotePdfControllerRef = useRef<AbortController | null>(null);
  const quotePdfRequestIdRef = useRef(0);

  // Pricing rules live in the dashboard. Fall back to the built-in defaults
  // until this request finishes, or if the database is unavailable.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/flight-markup", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.tiers)) {
          setMarkupTiers(data.tiers);
        }
      })
      .catch(() => {
        // Keep the default bands.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!passengersOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        passengersRef.current &&
        !passengersRef.current.contains(event.target as Node)
      ) {
        setPassengersOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPassengersOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [passengersOpen]);

  useEffect(() => {
    if (!datePickerField) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        datePickerRef.current &&
        !datePickerRef.current.contains(event.target as Node)
      ) {
        setDatePickerField(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDatePickerField(null);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [datePickerField]);

  // ─── Search ──────────────────────────────────────────

  const handleSearch = useCallback(async () => {
    const from = departureCode.trim().toUpperCase();
    const to = arrivalCode.trim().toUpperCase();

    if (!from || !to || !outboundDate) {
      setFormError("Add your airports and departure date to search.");
      return;
    }
    if (from === to) {
      setFormError("Choose two different airports.");
      return;
    }
    if (tripType === "round" && !returnDate) {
      setFormError("Add a return date, or switch to one way.");
      return;
    }
    if (tripType === "round" && returnDate < outboundDate) {
      setFormError("Your return date must be on or after your departure date.");
      return;
    }

    setFormError(null);
    setMobileNavOpen(false);
    setPassengersOpen(false);
    setDatePickerField(null);
    setView("results");
    setSortBy("best");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTotalLoading(true);
    setSelectedOutbound(null);
    setReturnResults(null);
    setSelectedReturn(null);
    setCopiedQuote(false);
    setPreparedFor("");

    // Round trip = ONE combined search (type=1): SerpAPI returns each
    // itinerary with outbound + return legs and a combined fare. This is
    // half the API cost of two one-way searches, and Google only offers
    // combined round-trip fares from a single round-trip query.
    const searches: {
      label: string;
      from: string;
      to: string;
      date: string;
      returnDate?: string;
    }[] = [
      {
        label: `${from} → ${to}`,
        from,
        to,
        date: outboundDate,
        returnDate: tripType === "round" ? returnDate : undefined,
      },
    ];

    const initialLegs: LegResults[] = searches.map((s) => ({
      label: s.label,
      departureCode: s.from,
      arrivalCode: s.to,
      date: s.date,
      best: [],
      other: [],
      loading: true,
      error: null,
    }));
    setLegs(initialLegs);

    // Fetch all legs in parallel (single combined search for round trips)
    const results = await Promise.all(
      searches.map(async (search, i) => {
        const params = new URLSearchParams({
          departure_id: search.from,
          arrival_id: search.to,
          outbound_date: search.date,
          type: tripType === "round" ? "1" : "2",
          currency: "USD",
          hl: "en",
          adults,
        });
        if (search.returnDate) {
          params.set("return_date", search.returnDate);
        }
        addPassengerParams(params, adults, children, infants, cabinClass);

        try {
          const res = await fetch(`/api/staff/flight-search?${params.toString()}`);
          const data = await res.json();
          if (!res.ok) {
            return { ...initialLegs[i], loading: false, error: data.error || "Search failed" };
          }
          return {
            ...initialLegs[i],
            loading: false,
            best: data.best_flights || [],
            other: data.other_flights || [],
            error: null,
            booking_token: data.booking_token || null,
          };
        } catch {
          return { ...initialLegs[i], loading: false, error: "Network error — check your connection" };
        }
      })
    );

    setLegs(results);

    setTotalLoading(false);
    setExpandedCards(new Set());
  }, [
    departureCode,
    arrivalCode,
    outboundDate,
    returnDate,
    adults,
    children,
    infants,
    cabinClass,
    tripType,
  ]);

  // ─── Premium calc ────────────────────────────────────

  const calcFinalPrice = useCallback(
    (basePrice: number): { premium: number; total: number; rate: number } => {
      return applyFlightMarkup(basePrice, markupTiers);
    },
    [markupTiers]
  );

  // Round trip: the return option's price is the full combined fare for that
  // outbound + return pairing. Before a return is picked, show the outbound's
  // combined fare as the estimate.
  const selectedBasePrice =
    tripType === "round"
      ? (selectedReturn?.price ?? selectedOutbound?.price ?? 0)
      : (selectedOutbound?.price ?? 0);
  const combinedFinal = calcFinalPrice(selectedBasePrice);

  // ─── Select outbound (round trip: also fetch matching return flights) ──

  const selectOutbound = useCallback(
    async (itinerary: FlightItinerary) => {
      setSelectedOutbound(itinerary);
      setSelectedReturn(null);
      setReturnResults(null);
      setReturnError(null);
      if (tripType === "round") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      if (tripType !== "round" || !itinerary.departure_token) return;

      setReturnLoading(true);
      try {
        const params = new URLSearchParams({
          departure_id: itinerary.flights[0]?.departure_airport.id || "",
          arrival_id:
            itinerary.flights[itinerary.flights.length - 1]?.arrival_airport.id || "",
          outbound_date:
            itinerary.flights[0]?.departure_airport.time?.split(" ")[0] || "",
          type: "1",
          currency: "USD",
          hl: "en",
          adults,
        });
        if (returnDate) params.set("return_date", returnDate);
        addPassengerParams(params, adults, children, infants, cabinClass);
        params.set("departure_token", itinerary.departure_token);

        const res = await fetch(`/api/staff/flight-search?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load return flights");
        }
        setReturnResults(
          [...(data.best_flights || []), ...(data.other_flights || [])].filter(
            (itinerary: FlightItinerary) => (itinerary.price ?? 0) > 0
          )
        );
      } catch (e) {
        setReturnError(e instanceof Error ? e.message : "Failed to load return flights");
      } finally {
        setReturnLoading(false);
      }
    },
    [adults, children, infants, cabinClass, returnDate, tripType]
  );

  // ─── Copy quote ──────────────────────────────────────

  const copyCombinedQuote = useCallback(() => {
    const clientName = preparedFor.trim();
    if (!clientName) return;
    let text = `✈️ Arc Travel & Tours — Flight Quote\n`;
    text += `Prepared for: ${clientName}\n`;
    text += `${departureCode.toUpperCase()} → ${arrivalCode.toUpperCase()} · ${outboundDate}`;
    if (tripType === "round") {
      text += ` → ${returnDate}`;
    }
    text += ` · ${adults} adult${adults !== "1" ? "s" : ""}`;
    if (children && children !== "0") {
      text += ` + ${children} child${children !== "1" ? "ren" : ""}`;
    }
    if (infants && infants !== "0") {
      text += ` + ${infants} infant${infants !== "1" ? "s" : ""}`;
    }
    text += ` · ${cabinClassLabel(cabinClass)}`;
    text += `\n\n`;

    const addItinerary = (
      itinerary: { flights: FlightSegment[]; layovers: Layover[] },
      title: string
    ) => {
      text += `── ${title} ──\n`;
      itinerary.flights.forEach((seg, i) => {
        text += `  ${seg.departure_airport.id} ${formatTime(seg.departure_airport.time)} → ${seg.arrival_airport.id} ${formatTime(seg.arrival_airport.time)}`;
        text += `  (${formatDuration(seg.duration)})\n`;
        text += `  ${seg.airline} ${seg.flight_number} · ${seg.travel_class}\n`;
        if (i < itinerary.flights.length - 1) {
          const layover = itinerary.layovers[i];
          if (layover) {
            text += `  ⏱️ Layover in ${layover.name} — ${formatDuration(layover.duration)}${layover.overnight ? " (overnight)" : ""}\n`;
          }
        }
      });
      text += `\n`;
    };

    if (tripType === "round") {
      if (selectedOutbound) {
        addItinerary(selectedOutbound, "DEPARTURE");
      }
      if (selectedReturn) {
        addItinerary(selectedReturn, "RETURN");
      } else {
        text += `RETURN: (no return flight selected yet)\n\n`;
      }
    } else if (selectedOutbound) {
      addItinerary(selectedOutbound, "FLIGHT");
    }

    text += `---\n`;
    text += `Total price:  US$${combinedFinal.total.toFixed(2)}\n`;
    text += `Includes taxes and service fees.\n`;
    text += `\nArc Travel & Tours — trusted travel since 2025`;
    text += `\n📞 ${contactInfo.phone}`;

    void copyTextToClipboard(text).then((copied) => {
      if (!copied) return;
      setCopiedQuote(true);
      setTimeout(() => setCopiedQuote(false), 2000);
    });
  }, [
    selectedOutbound,
    selectedReturn,
    combinedFinal,
    departureCode,
    arrivalCode,
    outboundDate,
    returnDate,
    adults,
    children,
    infants,
    cabinClass,
    tripType,
    preparedFor,
  ]);

  // ─── Has results? ────────────────────────────────────────
  const hasResults = legs.some((leg) =>
    [...leg.best, ...leg.other].some((itinerary) => (itinerary.price ?? 0) > 0)
  );
  const allErrors = legs.every((leg) => leg.error && !leg.loading);
  const anyLoading = legs.some((leg) => leg.loading) || totalLoading;
  const choosingReturn = tripType === "round" && !!selectedOutbound;
  const selectionComplete =
    !!selectedOutbound && (tripType === "oneway" || !!selectedReturn);
  const hasPreparedFor = preparedFor.trim().length > 0;
  const adultCount = Number(adults);
  const childCount = Number(children);
  const infantCount = Number(infants);
  const travellerCount = adultCount + childCount + infantCount;
  const maxAdults = Math.max(1, MAX_PASSENGERS - childCount - infantCount);
  const maxChildren = Math.max(0, MAX_PASSENGERS - adultCount - infantCount);
  const maxInfants = Math.max(
    0,
    Math.min(adultCount, MAX_PASSENGERS - adultCount - childCount)
  );
  const passengerSummary = passengersLabel(
    adults,
    children,
    infants,
    cabinClass
  );
  const priceUnit = travellerCount > 1 ? "total" : "per person";
  const searchSummaryDate =
    tripType === "round"
      ? formatDateRange(outboundDate, returnDate)
      : formatDateShort(outboundDate);
  const resultsDateLine =
    tripType === "round"
      ? `Round trip · ${formatDateRange(outboundDate, returnDate)} · ${passengerSummary}`
      : `${formatDateLong(outboundDate)} · ${passengerSummary}`;

  const sortItineraries = (items: FlightItinerary[]): FlightItinerary[] => {
    if (sortBy === "fastest") {
      return [...items].sort((a, b) => a.total_duration - b.total_duration);
    }
    if (sortBy === "cheapest") {
      return [...items].sort(
        (a, b) =>
          calcFinalPrice(a.price ?? 0).total - calcFinalPrice(b.price ?? 0).total
      );
    }
    return items;
  };

  const returnResultGroups =
    returnResults && returnResults.length > 0
      ? (() => {
          const sorted = sortItineraries(returnResults);
          if (sortBy !== "best" || !selectedOutbound) {
            return [{ label: null, items: sorted }];
          }

          const outboundSignature = itineraryAirlineSignature(selectedOutbound);
          const sameAirline = sorted.filter(
            (itinerary) =>
              itineraryAirlineSignature(itinerary) === outboundSignature
          );
          const mixed = sorted.filter(
            (itinerary) =>
              itineraryAirlineSignature(itinerary) !== outboundSignature
          );

          return [
            ...(sameAirline.length
              ? [{ label: "Same airline" as string | null, items: sameAirline }]
              : []),
            ...(mixed.length
              ? [
                  {
                    label:
                      sameAirline.length > 0
                        ? ("Mixed airlines" as string | null)
                        : null,
                    items: mixed,
                  },
                ]
              : []),
          ];
        })()
      : [];

  // ─── Client-ready PDF ───────────────────────────────

  const quoteSelectionKey = [
    tripType,
    departureCode,
    arrivalCode,
    outboundDate,
    returnDate,
    adults,
    children,
    infants,
    cabinClass,
    preparedFor.trim(),
    selectedOutbound ? itineraryKey(selectedOutbound) : "no-outbound",
    selectedReturn ? itineraryKey(selectedReturn) : "no-return",
  ].join("|");
  const quotePdfMode =
    quotePdfRequest?.key === quoteSelectionKey ? quotePdfRequest.mode : null;
  const quotePdfNotice =
    quotePdfToast?.key === quoteSelectionKey ? quotePdfToast : null;

  // A PDF request is tied to one exact selection. If the staff member changes
  // a flight, passenger count or date, cancel the stale request. The request
  // and toast carry their selection key, so stale feedback is never shown for
  // the new itinerary.
  useEffect(() => {
    quotePdfControllerRef.current?.abort();
    quotePdfControllerRef.current = null;
  }, [quoteSelectionKey]);

  useEffect(
    () => () => {
      quotePdfControllerRef.current?.abort();
    },
    []
  );

  useEffect(() => {
    if (!quotePdfToast) return;
    const timer = window.setTimeout(() => setQuotePdfToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [quotePdfToast]);

  const notifyQuotePdf = (
    kind: "success" | "error",
    message: string
  ) => {
    setQuotePdfToast({ kind, message, id: Date.now(), key: quoteSelectionKey });
  };

  const toQuoteLeg = (itinerary: FlightItinerary): FlightQuoteLeg => ({
    flights: itinerary.flights.map((segment) => ({
      airline: segment.airline,
      flightNumber: segment.flight_number,
      cabin: segment.travel_class || cabinClassLabel(cabinClass),
      from: {
        code: segment.departure_airport.id.toUpperCase(),
        name: segment.departure_airport.name,
        city: airportCity(segment.departure_airport.id),
        time: segment.departure_airport.time,
      },
      to: {
        code: segment.arrival_airport.id.toUpperCase(),
        name: segment.arrival_airport.name,
        city: airportCity(segment.arrival_airport.id),
        time: segment.arrival_airport.time,
      },
      duration: segment.duration,
    })),
    layovers: itinerary.layovers.map((layover) => ({
      code: layover.id.toUpperCase(),
      name: layover.name,
      duration: layover.duration,
      overnight: layover.overnight,
    })),
    totalDuration: itinerary.total_duration,
    fare: itinerary.price ?? 0,
  });

  const handleQuotePdf = async (mode: "share" | "download") => {
    if (
      !selectionComplete ||
      !selectedOutbound ||
      !hasPreparedFor ||
      quotePdfMode
    ) {
      return;
    }

    const requestId = quotePdfRequestIdRef.current + 1;
    quotePdfRequestIdRef.current = requestId;
    const controller = new AbortController();
    quotePdfControllerRef.current?.abort();
    quotePdfControllerRef.current = controller;
    setQuotePdfRequest({ id: requestId, key: quoteSelectionKey, mode });
    setQuotePdfToast(null);

    try {
      const payload: FlightQuotePayload = {
        tripType,
        departureCode: departureCode.toUpperCase(),
        arrivalCode: arrivalCode.toUpperCase(),
        outboundDate,
        ...(tripType === "round" && returnDate ? { returnDate } : {}),
        preparedFor: preparedFor.trim(),
        passengers: {
          adults: adultCount,
          children: childCount,
          infants: infantCount,
          cabinClass: cabinClassLabel(cabinClass),
        },
        outbound: toQuoteLeg(selectedOutbound),
        ...(tripType === "round" && selectedReturn
          ? { return: toQuoteLeg(selectedReturn) }
          : {}),
      };
      const { blob, filename } = await requestFlightQuotePdf(
        payload,
        controller.signal
      );
      if (controller.signal.aborted) return;

      if (mode === "download") {
        saveFlightQuotePdf(blob, filename);
        notifyQuotePdf(
          "success",
          "PDF downloaded — ready to attach to your message."
        );
        return;
      }

      const outcome = await shareOrSaveFlightQuotePdf(
        blob,
        filename,
        `Flight itinerary — ${departureCode.toUpperCase()} to ${arrivalCode.toUpperCase()}`
      );
      if (outcome === "shared") {
        notifyQuotePdf("success", "Itinerary shared.");
      } else if (outcome === "downloaded") {
        notifyQuotePdf(
          "success",
          "PDF downloaded — ready to attach to your message."
        );
      }
    } catch (error) {
      if (
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      if (error instanceof FlightQuotePdfError && error.status === 401) {
        window.location.href = "/staff/login";
        return;
      }
      notifyQuotePdf(
        "error",
        error instanceof Error && error.message
          ? error.message
          : "Could not prepare the itinerary PDF. Please try again."
      );
    } finally {
      if (quotePdfControllerRef.current === controller) {
        quotePdfControllerRef.current = null;
      }
      setQuotePdfRequest((current) =>
        current?.id === requestId ? null : current
      );
    }
  };

  const openSearch = () => {
    setView("search");
    setFormError(null);
    setMobileNavOpen(false);
    setPassengersOpen(false);
    setDatePickerField(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const swapAirports = () => {
    const departing = departureCode;
    setDepartureCode(arrivalCode);
    setArrivalCode(departing);
    setFormError(null);
    setPassengersOpen(false);
    setDatePickerField(null);
  };

  const openDatePicker = (field: "depart" | "return") => {
    setPassengersOpen(false);
    setDatePickerField(field);
    const selectedDate = parseIsoDate(
      field === "return" ? returnDate : outboundDate
    );
    setDateViewMonth(getMonthStart(selectedDate ?? new Date()));
  };

  const selectDate = (iso: string) => {
    if (datePickerField === "depart") {
      setOutboundDate(iso);
      setFormError(null);
      if (tripType === "round") {
        if (returnDate < iso) setReturnDate(iso);
        setDatePickerField("return");
      } else {
        setDatePickerField(null);
      }
      return;
    }

    if (datePickerField === "return") {
      if (iso < outboundDate) return;
      setReturnDate(iso);
      setFormError(null);
      setDatePickerField(null);
    }
  };

  const clearOutboundSelection = () => {
    setSelectedOutbound(null);
    setSelectedReturn(null);
    setReturnResults(null);
    setReturnError(null);
    setExpandedCards(new Set());
  };

  // ─── Toggle card expand ─────────────────────────────────

  const toggleExpand = (key: string) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // ─── Render ──────────────────────────────────────────

  if (view === "search") {
    return (
      <div className="min-h-screen bg-white text-[#0b1b33]">
        <section className="rounded-b-[32px] bg-gradient-to-br from-[#002a62] via-[#1d2c7e] to-[#3d2e9c] pb-10 sm:rounded-b-[56px] sm:pb-12">
          <div className="mx-auto max-w-[1180px] px-4 sm:px-6 xl:px-0">
            {/* Portal top bar */}
            <div className="flex h-[68px] items-center justify-between gap-3">
              <a
                href="https://arctravel.co.zw"
                className="flex shrink-0 items-center gap-2 text-white"
              >
                <Plane className="h-5 w-5" />
                <span className="text-base font-semibold tracking-tight sm:text-[19px]">
                  Arc Travel &amp; Tours
                </span>
              </a>
              <nav className="hidden items-center gap-7 lg:flex" aria-label="Arc Travel">
                <span className="text-sm font-semibold text-white">Flights</span>
                {[
                  ["Destinations", "https://arctravel.co.zw/destinations"],
                  ["Car hire", "https://arctravel.co.zw/services/car-rentals"],
                  ["Visas", "https://arctravel.co.zw/services/visa-assistance"],
                  ["Contact", "https://arctravel.co.zw/contact"],
                ].map(([label, href]) => (
                  <a
                    key={label}
                    href={href}
                    className="text-sm font-medium text-white/70 transition-colors hover:text-white"
                  >
                    {label}
                  </a>
                ))}
              </nav>
              <div className="hidden items-center gap-2 sm:flex">
                <a
                  href="https://dashboard.arctravel.co.zw"
                  className="inline-flex rounded-full border border-white/30 px-3.5 py-2 text-xs font-medium text-white/85 transition-colors hover:bg-white/10"
                >
                  Dashboard
                </a>
                <button
                  type="button"
                  onClick={logoutStaff}
                  className="rounded-full border border-white/30 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10"
                >
                  Log out
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen((open) => !open)}
                aria-expanded={mobileNavOpen}
                aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/10 sm:hidden"
              >
                {mobileNavOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>

            {mobileNavOpen && (
              <nav
                className="mb-3 rounded-2xl border border-white/15 bg-white/10 p-2 sm:hidden"
                aria-label="Mobile navigation"
              >
                {[
                  ["Destinations", "https://arctravel.co.zw/destinations"],
                  ["Car hire", "https://arctravel.co.zw/services/car-rentals"],
                  ["Visas", "https://arctravel.co.zw/services/visa-assistance"],
                  ["Contact", "https://arctravel.co.zw/contact"],
                ].map(([label, href]) => (
                  <a
                    key={label}
                    href={href}
                    className="block rounded-xl px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
                  >
                    {label}
                  </a>
                ))}
                <div className="mt-2 flex items-center gap-2 border-t border-white/15 px-1 pt-3">
                  <a
                    href="https://dashboard.arctravel.co.zw"
                    className="flex-1 rounded-full bg-white px-3 py-2 text-center text-xs font-semibold text-[#002a62]"
                  >
                    Dashboard
                  </a>
                  <button
                    type="button"
                    onClick={logoutStaff}
                    className="flex-1 rounded-full border border-white/30 px-3 py-2 text-xs font-medium text-white"
                  >
                    Log out
                  </button>
                </div>
              </nav>
            )}

            {/* Headline */}
            <div className="mx-auto max-w-[780px] pb-7 pt-2 text-center sm:pb-9 sm:pt-8">
              <h1 className="text-[34px] font-semibold leading-[1.12] tracking-[-0.02em] text-white sm:text-[56px]">
                The world is waiting for you
              </h1>
              <p className="mx-auto mt-3 max-w-[620px] text-[15px] leading-relaxed text-white/75 sm:text-lg">
                Live fares from Harare, Johannesburg and beyond — compare airlines
                in one search.
              </p>
            </div>

            {/* Search */}
            <div id="flight-search-card" className="relative">
              <div className="mb-3 flex justify-start sm:justify-center">
                <div
                  className="inline-flex rounded-full bg-white/10 p-1 backdrop-blur-sm"
                  role="group"
                  aria-label="Trip type"
                >
                  <button
                    type="button"
                    aria-pressed={tripType === "round"}
                    onClick={() => {
                      setTripType("round");
                      setDatePickerField(null);
                    }}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                      tripType === "round"
                        ? "bg-white text-[#0b1b33] shadow-sm"
                        : "text-white/75 hover:text-white"
                    }`}
                  >
                    Round trip
                  </button>
                  <button
                    type="button"
                    aria-pressed={tripType === "oneway"}
                    onClick={() => {
                      setTripType("oneway");
                      setDatePickerField(null);
                    }}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                      tripType === "oneway"
                        ? "bg-white text-[#0b1b33] shadow-sm"
                        : "text-white/75 hover:text-white"
                    }`}
                  >
                    One way
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 xl:flex-row xl:items-stretch">
                <div className="flex min-w-0 flex-1 flex-col rounded-2xl border border-[#e3e9f2] bg-white shadow-[0_12px_40px_-8px_rgba(11,27,51,0.35)] xl:flex-row">
                  {/* From + swap + to */}
                  <div className="relative grid min-w-0 flex-1 grid-cols-1 sm:grid-cols-2">
                    <div className="min-w-0 px-4 py-3 sm:py-3.5">
                      <label
                        htmlFor="flight-from"
                        className="block text-[11px] font-medium text-[#566a84]"
                      >
                        From
                      </label>
                      <AirportInput
                        id="flight-from"
                        ariaLabel="From airport"
                        value={departureCode}
                        onChange={(value) => {
                          setDepartureCode(value);
                          setFormError(null);
                        }}
                      />
                    </div>
                    <div className="relative min-w-0 border-t border-[#e3e9f2] px-4 py-3 sm:border-l sm:border-t-0 sm:py-3.5 sm:pl-8">
                      <label
                        htmlFor="flight-to"
                        className="block text-[11px] font-medium text-[#566a84]"
                      >
                        To
                      </label>
                      <AirportInput
                        id="flight-to"
                        ariaLabel="To airport"
                        menuAlign="right"
                        value={arrivalCode}
                        onChange={(value) => {
                          setArrivalCode(value);
                          setFormError(null);
                        }}
                      />
                      <button
                        type="button"
                        onClick={swapAirports}
                        className="absolute left-0 top-1/2 hidden h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#ffd2a6] bg-white text-[#ff8912] shadow-sm transition-colors hover:border-[#ff8912] hover:bg-[#fff7ef] active:scale-95 sm:flex"
                        title="Swap airports"
                        aria-label="Swap airports"
                      >
                        <ArrowLeftRight className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={swapAirports}
                      className="absolute right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#ffd2a6] bg-white text-[#ff8912] shadow-sm transition-colors hover:border-[#ff8912] hover:bg-[#fff7ef] active:scale-95 sm:hidden"
                      title="Swap airports"
                      aria-label="Swap airports"
                    >
                      <ArrowLeftRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Dates */}
                  <div
                    ref={datePickerRef}
                    className={`relative grid border-t border-[#e3e9f2] xl:shrink-0 xl:border-l xl:border-t-0 ${
                      tripType === "round"
                        ? "grid-cols-2 xl:w-[330px]"
                        : "grid-cols-1 xl:w-[180px]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        datePickerField === "depart"
                          ? setDatePickerField(null)
                          : openDatePicker("depart")
                      }
                      aria-haspopup="dialog"
                      aria-expanded={datePickerField === "depart"}
                      aria-controls={
                        datePickerField ? "flight-date-picker" : undefined
                      }
                      className={`relative min-w-0 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#002a62]/30 sm:py-3.5 ${
                        tripType === "oneway" ? "pr-10" : ""
                      } ${datePickerField === "depart" ? "bg-[#f4f9ff]" : "hover:bg-[#f8fbff]"}`}
                    >
                      <span className="block text-[11px] font-medium text-[#566a84]">
                        Depart
                      </span>
                      <span className="mt-0.5 block truncate text-[14px] font-semibold text-[#0b1b33] sm:text-[15px]">
                        {formatDateField(outboundDate)}
                      </span>
                      {tripType === "oneway" && (
                        <CalendarDays className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#566a84]" />
                      )}
                    </button>
                    {tripType === "round" && (
                      <button
                        type="button"
                        onClick={() =>
                          datePickerField === "return"
                            ? setDatePickerField(null)
                            : openDatePicker("return")
                        }
                        aria-haspopup="dialog"
                        aria-expanded={datePickerField === "return"}
                        aria-controls={
                          datePickerField ? "flight-date-picker" : undefined
                        }
                        className={`relative min-w-0 border-l border-[#e3e9f2] px-4 py-3 pr-10 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#002a62]/30 sm:py-3.5 ${
                          datePickerField === "return"
                            ? "bg-[#f4f9ff]"
                            : "hover:bg-[#f8fbff]"
                        }`}
                      >
                        <span className="block text-[11px] font-medium text-[#566a84]">
                          Return
                        </span>
                        <span className="mt-0.5 block truncate text-[14px] font-semibold text-[#0b1b33] sm:text-[15px]">
                          {formatDateField(returnDate)}
                        </span>
                        <CalendarDays className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#566a84]" />
                      </button>
                    )}
                    {datePickerField && (
                      <DatePickerPanel
                        field={datePickerField}
                        viewMonth={dateViewMonth}
                        tripType={tripType}
                        outboundDate={outboundDate}
                        returnDate={returnDate}
                        onShiftMonth={(delta) =>
                          setDateViewMonth((month) => addMonths(month, delta))
                        }
                        onSelectDate={selectDate}
                        onClose={() => setDatePickerField(null)}
                      />
                    )}
                  </div>

                  {/* Passengers + class */}
                  <div
                    ref={passengersRef}
                    className="relative min-w-0 border-t border-[#e3e9f2] px-4 py-3 sm:py-3.5 xl:w-[212px] xl:shrink-0 xl:border-l xl:border-t-0"
                  >
                    <label
                      htmlFor="flight-passengers"
                      className="block text-[11px] font-medium text-[#566a84]"
                    >
                      Passengers, class
                    </label>
                    <button
                      id="flight-passengers"
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={passengersOpen}
                      aria-controls={
                        passengersOpen ? "flight-passenger-panel" : undefined
                      }
                      title={passengerSummary}
                      onClick={() => {
                        setDatePickerField(null);
                        setPassengersOpen((open) => !open);
                      }}
                      className="flex h-6 w-full min-w-0 items-center justify-between gap-1 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-[#002a62]/30"
                    >
                      <span className="truncate text-[13px] font-semibold text-[#0b1b33] sm:text-[14px]">
                        {passengerSummary}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#566a84] transition-transform ${
                          passengersOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {passengersOpen && (
                      <>
                        <button
                          type="button"
                          aria-label="Close passenger selector"
                          tabIndex={-1}
                          onClick={() => setPassengersOpen(false)}
                          className="fixed inset-0 z-[65] bg-[#0b1b33]/25 sm:hidden"
                        />
                        <div
                          id="flight-passenger-panel"
                          role="dialog"
                          aria-label="Select passengers and cabin class"
                          className="fixed bottom-3 left-3 right-3 z-[70] max-h-[80vh] overflow-y-auto rounded-2xl border border-[#e3e9f2] bg-white p-4 text-[#0b1b33] shadow-[0_24px_60px_-18px_rgba(11,27,51,0.45)] sm:absolute sm:bottom-auto sm:left-auto sm:right-0 sm:top-full sm:z-[60] sm:mt-2 sm:max-h-none sm:w-[360px] sm:p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold">Passengers</p>
                              <p className="mt-0.5 text-[11px] text-[#566a84]">
                                Maximum {MAX_PASSENGERS} passengers
                              </p>
                            </div>
                            <span className="rounded-full bg-[#f5f7fb] px-2.5 py-1 text-[11px] font-semibold text-[#566a84]">
                              {travellerCount}/{MAX_PASSENGERS}
                            </span>
                          </div>

                          <div className="mt-2 divide-y divide-[#e9eef5]">
                            <PassengerStepper
                              label="Adults"
                              hint="12+ years"
                              value={adultCount}
                              min={Math.max(1, infantCount)}
                              max={maxAdults}
                              onChange={(value) => {
                                setAdults(String(value));
                                setFormError(null);
                              }}
                            />
                            <PassengerStepper
                              label="Children"
                              hint="2–12 years"
                              value={childCount}
                              min={0}
                              max={maxChildren}
                              onChange={(value) => {
                                setChildren(String(value));
                                setFormError(null);
                              }}
                            />
                            <PassengerStepper
                              label="Infants"
                              hint="Up to 2 years — max 1 per adult"
                              value={infantCount}
                              min={0}
                              max={maxInfants}
                              onChange={(value) => {
                                setInfants(String(value));
                                setFormError(null);
                              }}
                            />
                          </div>

                          <div className="mt-4 border-t border-[#e9eef5] pt-4">
                            <p className="text-sm font-semibold">Class</p>
                            <div
                              className="mt-2 flex flex-wrap gap-2"
                              role="group"
                              aria-label="Cabin class"
                            >
                              {CABIN_CLASS_OPTIONS.map((option) => {
                                const active = cabinClass === option.value;
                                return (
                                  <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => {
                                      setCabinClass(option.value);
                                      setFormError(null);
                                    }}
                                    className={`h-9 rounded-full border px-4 text-xs font-semibold transition-colors ${
                                      active
                                        ? "border-[#ff8912] bg-[#ff8912] text-[#0b1b33]"
                                        : "border-[#d8e1ed] bg-white text-[#0b1b33] hover:bg-[#f5f7fb]"
                                    }`}
                                  >
                                    {option.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setPassengersOpen(false)}
                            className="mt-5 flex h-11 w-full items-center justify-center rounded-xl bg-[#ff8912] text-sm font-semibold text-[#0b1b33] transition-all hover:bg-[#f07c05] active:scale-[0.98]"
                          >
                            OK
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={
                    anyLoading ||
                    !departureCode.trim() ||
                    !arrivalCode.trim() ||
                    !outboundDate ||
                    (tripType === "round" && !returnDate)
                  }
                  className="flex h-12 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#ff8912] px-6 text-[15px] font-semibold text-[#0b1b33] shadow-sm transition-all hover:bg-[#f07c05] active:scale-[0.97] disabled:opacity-50 xl:h-auto xl:w-[160px]"
                >
                  {anyLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Searching…
                    </>
                  ) : (
                    "Search flights"
                  )}
                </button>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-red-300/40 bg-red-500/15 px-3 py-2 text-xs text-red-50"
                >
                  {formError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-medium text-white/65">
                  Quick routes
                </span>
                {[
                  ["HRE", "JNB"],
                  ["HRE", "DXB"],
                  ["HRE", "CPT"],
                  ["HRE", "NBO"],
                  ["HRE", "LHR"],
                  ["HRE", "VFA"],
                ].map(([from, to]) => (
                  <button
                    key={`${from}-${to}`}
                    type="button"
                    aria-label={`${from} to ${to}`}
                    onClick={() => {
                      setDepartureCode(from);
                      setArrivalCode(to);
                      setFormError(null);
                    }}
                    className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-all hover:border-white/40 hover:bg-white/20 active:scale-95"
                  >
                    <span className="inline-flex items-center gap-1">
                      {from}
                      <ArrowRight className="h-3 w-3" />
                      {to}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
        {/* Trust strip */}
        <section className="border-b border-[#e3e9f2]/70 bg-white">
          <div className="mx-auto grid max-w-[1180px] gap-5 px-4 py-7 sm:grid-cols-3 sm:px-6 xl:px-0">
            {[
              {
                icon: BadgeCheck,
                title: "Live fares, one search",
                text: "Compare hundreds of airlines across every route.",
              },
              {
                icon: Headphones,
                title: "Talk to a real person",
                text: "Our Harare team answers on phone and WhatsApp.",
              },
              {
                icon: Route,
                title: "One team for the whole trip",
                text: "Flights, visas, car hire and stays, arranged together.",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f5f7fb]">
                  <item.icon className="h-5 w-5 text-[#ba5c00]" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#566a84]">
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Popular routes */}
        <section className="mx-auto max-w-[1180px] px-4 pb-14 pt-8 sm:px-6 sm:pb-16 sm:pt-10 xl:px-0">
          <div className="flex items-end justify-between gap-4">
            <h2 className="max-w-[420px] text-2xl font-semibold leading-[1.2] sm:text-[30px]">
              Popular routes from Harare
            </h2>
            <a
              href="https://arctravel.co.zw/destinations"
              className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-[#ba5c00] transition-colors hover:text-[#8a4500] sm:inline-flex"
            >
              All destinations
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {POPULAR_ROUTES.map((route) => (
              <button
                key={route.code}
                type="button"
                onClick={() => {
                  setDepartureCode("HRE");
                  setArrivalCode(route.code);
                  setFormError(null);
                  document
                    .getElementById("flight-search-card")
                    ?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className="group flex min-w-0 overflow-hidden rounded-2xl border border-[#e3e9f2] bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#c8d3e2] hover:shadow-md sm:block"
              >
                <div className="relative h-[76px] w-24 shrink-0 overflow-hidden sm:h-[150px] sm:w-full">
                  <Image
                    src={route.image}
                    alt={route.city}
                    fill
                    sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 96px"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <span className="absolute bottom-2 left-3 text-[19px] font-bold text-white sm:bottom-3 sm:left-4 sm:text-[26px]">
                    {route.code}
                  </span>
                </div>
                <div className="min-w-0 flex-1 p-3 sm:p-4">
                  <p className="text-[15px] font-semibold sm:text-[17px]">
                    {route.city}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#566a84] sm:text-xs">
                    Harare
                    <ArrowRight className="h-3 w-3 shrink-0" />
                    {route.city}
                  </p>
                  <p className="mt-1 text-[13px] font-semibold sm:mt-1.5 sm:text-base">
                    Search live fares
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-[1180px] px-4 pb-14 sm:px-6 xl:px-0">
          <h2 className="text-2xl font-semibold sm:text-[30px]">
            Questions, answered
          </h2>
          <div className="mt-3 border-t border-[#e3e9f2]">
            {PORTAL_FAQS.map((faq, index) => {
              const open = openFaq === index;
              return (
                <div key={faq.question} className="border-b border-[#e3e9f2]">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left sm:py-[18px]"
                  >
                    <span className="text-[15px] font-medium sm:text-[17px]">
                      {faq.question}
                    </span>
                    {open ? (
                      <Minus className="h-[18px] w-[18px] shrink-0 text-[#566a84]" />
                    ) : (
                      <Plus className="h-[18px] w-[18px] shrink-0 text-[#566a84]" />
                    )}
                  </button>
                  {open && (
                    <p className="max-w-[820px] pb-4 text-sm leading-relaxed text-[#566a84] sm:text-[15px]">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <PortalFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#0b1b33]">
      {/* Results bar */}
      <section className="rounded-b-[28px] bg-gradient-to-br from-[#002a62] via-[#1d2c7e] to-[#3d2e9c] pb-6 sm:rounded-b-[40px] sm:pb-8">
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6 xl:px-0">
          <div className="flex h-16 items-center justify-between gap-3">
            <a
              href="https://arctravel.co.zw"
              className="flex items-center gap-2 text-white"
            >
              <Plane className="h-5 w-5" />
              <span className="text-base font-semibold tracking-tight sm:text-[17px]">
                Arc Travel &amp; Tours
              </span>
            </a>
            <button
              type="button"
              onClick={openSearch}
              className="-mr-2 inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              New search
            </button>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-white/10 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5">
            <p className="min-w-0 truncate text-base font-semibold text-white sm:text-[18px]">
              <span className="inline-flex items-center gap-1.5">
                {airportLabel(departureCode)}
                <ArrowRight className="mx-0.5 h-4 w-4 shrink-0 text-white/55" />
                {airportLabel(arrivalCode)}
              </span>
            </p>
            <p className="text-xs text-white/75 sm:text-sm">
              {searchSummaryDate}
              <span className="mx-1.5 text-white/40">·</span>
              {passengerSummary}
            </p>
            <button
              type="button"
              onClick={openSearch}
              className="inline-flex h-10 items-center self-start rounded-full bg-white px-4 text-xs font-semibold text-[#002a62] transition hover:bg-white/90 sm:self-auto"
            >
              Edit search
            </button>
          </div>
        </div>
      </section>

      {/* Results body */}
      <div
        className={`mx-auto max-w-[1180px] px-4 pt-6 sm:px-6 sm:pt-8 xl:px-0 lg:pb-14 ${
          selectedOutbound ? "pb-28" : "pb-14"
        }`}
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-7">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-[25px] font-semibold leading-tight tracking-[-0.01em] sm:text-[30px]">
                  {`Flights from ${airportCity(departureCode)} to ${airportCity(arrivalCode)}`}
                </h1>
                <p className="mt-1.5 text-[13px] text-[#566a84] sm:text-sm">
                  {resultsDateLine}
                </p>
              </div>
              {choosingReturn && (
                <button
                  type="button"
                  onClick={clearOutboundSelection}
                  className="rounded-full border border-[#d2dce9] bg-white px-4 py-2 text-xs font-semibold text-[#002a62] transition hover:bg-[#edf2f8]"
                >
                  Change outbound
                </button>
              )}
            </div>

            {/* Loading */}
            {anyLoading && (
              <div className="mt-6" aria-live="polite">
                <div className="mb-4 flex items-center gap-2 text-sm text-[#566a84]">
                  <RefreshCw className="h-4 w-4 animate-spin text-[#002a62]" />
                  Searching live fares
                </div>
                <div className="grid gap-3">
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="animate-pulse rounded-2xl border border-[#e3e9f2] bg-white p-5"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 rounded-xl bg-[#e9eef5]" />
                          <div>
                            <div className="h-4 w-36 rounded bg-[#e2e8f0]" />
                            <div className="mt-2 h-3 w-52 rounded bg-[#eef2f7]" />
                          </div>
                        </div>
                        <div className="h-8 w-20 rounded-full bg-[#e2e8f0]" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Errors */}
            {!anyLoading && allErrors && (
              <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="flex items-start gap-3">
                  <Shuffle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-red-800">
                      We couldn&apos;t load fares for this search
                    </p>
                    {legs.map((leg, index) =>
                      leg.error ? (
                        <p key={index} className="mt-1 text-xs leading-relaxed text-red-700">
                          {leg.label}: {leg.error}
                        </p>
                      ) : null
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleSearch}
                        className="rounded-full bg-[#002a62] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#00397f]"
                      >
                        Try again
                      </button>
                      <button
                        type="button"
                        onClick={openSearch}
                        className="rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                      >
                        Edit search
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* No results */}
            {!anyLoading && !allErrors && !hasResults && (
              <div className="mt-6 rounded-2xl border border-[#e3e9f2] bg-[#f5f7fb] px-6 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white">
                  <Plane className="h-5 w-5 text-[#566a84]" />
                </div>
                <h2 className="mt-4 text-lg font-semibold">No flights found</h2>
                <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#566a84]">
                  Try another date or a nearby airport — fares change throughout
                  the day.
                </p>
                <button
                  type="button"
                  onClick={openSearch}
                  className="mt-5 rounded-full bg-[#002a62] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#00397f]"
                >
                  Edit search
                </button>
              </div>
            )}

            {/* Outbound results */}
            {!anyLoading && hasResults && !choosingReturn && (
              <>
                <FlightSort sortBy={sortBy} onChange={setSortBy} />
                {legs.map((leg, legIndex) => {
                  const ordered = sortItineraries(
                    [...leg.best, ...leg.other].filter(
                      (itinerary) => (itinerary.price ?? 0) > 0
                    )
                  );
                  return (
                    <div key={legIndex} className="mt-4 grid gap-3">
                      {ordered.map((itinerary, index) => {
                        const key = `${legIndex}-${itineraryKey(itinerary)}-${index}`;
                        return (
                          <FlightCard
                            key={key}
                            itinerary={itinerary}
                            expanded={expandedCards.has(key)}
                            onToggle={() => toggleExpand(key)}
                            calcFinalPrice={calcFinalPrice}
                            selected={selectedOutbound === itinerary}
                            onSelect={() => selectOutbound(itinerary)}
                            tripType={tripType}
                            adults={adults}
                            childCount={children}
                            infants={infants}
                            cabinClass={cabinClass}
                            priceUnit={priceUnit}
                          />
                        );
                      })}
                    </div>
                  );
                })}
                {tripType === "round" && (
                  <p className="mt-4 text-xs leading-relaxed text-[#566a84]">
                    Pick an outbound flight and we&apos;ll load the matching
                    return options.
                  </p>
                )}
              </>
            )}

            {/* Return step */}
            {choosingReturn && (
              <div className="mt-4">
                {returnLoading && (
                  <div className="mt-5" aria-live="polite">
                    <div className="mb-4 flex items-center gap-2 text-sm text-[#566a84]">
                      <RefreshCw className="h-4 w-4 animate-spin text-[#002a62]" />
                      Loading return flights
                    </div>
                    <div className="grid gap-3">
                      {[0, 1].map((item) => (
                        <div
                          key={item}
                          className="h-[96px] animate-pulse rounded-2xl border border-[#e3e9f2] bg-white"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {!returnLoading && returnError && (
                  <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-900">
                      Return flights unavailable
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-800">
                      {returnError}
                    </p>
                    <button
                      type="button"
                      onClick={() => selectedOutbound && selectOutbound(selectedOutbound)}
                      className="mt-3 rounded-full bg-amber-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-800"
                    >
                      Try again
                    </button>
                  </div>
                )}

                {!returnLoading && !returnError && returnResults === null && (
                  <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
                    Return options aren&apos;t available for this fare. Choose
                    another outbound flight.
                  </div>
                )}

                {!returnLoading &&
                  !returnError &&
                  returnResults &&
                  returnResults.length > 0 && (
                    <>
                      <FlightSort sortBy={sortBy} onChange={setSortBy} />
                      <div className="mt-4 space-y-5">
                        {returnResultGroups.map((group, groupIndex) => (
                          <div key={group.label || groupIndex}>
                            {group.label && (
                              <div className="mb-2 flex items-center gap-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#566a84]">
                                  {group.label}
                                </p>
                                <span className="h-px flex-1 bg-[#e3e9f2]" />
                              </div>
                            )}
                            <div className="grid gap-3">
                              {group.items.map((itinerary, index) => {
                                const key = `return-${itineraryKey(itinerary)}-${groupIndex}-${index}`;
                                return (
                                  <FlightCard
                                    key={key}
                                    itinerary={itinerary}
                                    pairedOutbound={selectedOutbound}
                                    expanded={expandedCards.has(key)}
                                    onToggle={() => toggleExpand(key)}
                                    calcFinalPrice={calcFinalPrice}
                                    selected={selectedReturn === itinerary}
                                    onSelect={() => setSelectedReturn(itinerary)}
                                    tripType="round"
                                    adults={adults}
                                    childCount={children}
                                    infants={infants}
                                    cabinClass={cabinClass}
                                    priceUnit={priceUnit}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                {!returnLoading &&
                  !returnError &&
                  returnResults &&
                  returnResults.length === 0 && (
                    <div className="mt-5 rounded-2xl border border-[#e3e9f2] bg-[#f5f7fb] px-6 py-10 text-center">
                      <p className="text-sm font-semibold">
                        No return flights found
                      </p>
                      <p className="mt-1 text-xs text-[#566a84]">
                        Try another outbound flight or edit your dates.
                      </p>
                    </div>
                  )}
              </div>
            )}
          </div>

          <SelectionPanel
            tripType={tripType}
            selectedOutbound={selectedOutbound}
            selectedReturn={selectedReturn}
            combinedFinal={combinedFinal}
            calcFinalPrice={calcFinalPrice}
            outboundDate={outboundDate}
            returnDate={returnDate}
            copiedQuote={copiedQuote}
            returnLoading={returnLoading}
            travellerCount={travellerCount}
            adults={adults}
            childCount={children}
            infants={infants}
            cabinClass={cabinClass}
            onCopy={copyCombinedQuote}
            preparedFor={preparedFor}
            onPreparedForChange={setPreparedFor}
            quotePdfMode={quotePdfMode}
            onSharePdf={() => void handleQuotePdf("share")}
            onDownloadPdf={() => void handleQuotePdf("download")}
          />
        </div>
      </div>

      {/* On phones, keep the price and share action within reach while the
          traveller is choosing from the list. */}
      {selectedOutbound && (
        <div
          role="region"
          aria-label="Current flight selection"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dbe3ee] bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_28px_rgba(11,27,51,0.12)] backdrop-blur lg:hidden"
        >
          <div className="mx-auto flex max-w-[720px] items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#566a84]">
                {selectionComplete ? "Total" : "Estimated total"}
              </p>
              <p className="mt-0.5 text-[19px] font-bold leading-none tracking-tight text-[#0b1b33]">
                US${combinedFinal.total.toFixed(2)}
              </p>
              <p className="mt-1 truncate text-[10px] text-[#566a84]">
                {selectionComplete
                  ? hasPreparedFor
                    ? "Includes taxes and service fees"
                    : "Add client name to share"
                  : "Select a round-trip option"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void handleQuotePdf("share")}
                disabled={
                  !selectionComplete || !hasPreparedFor || quotePdfMode !== null
                }
                aria-label={
                  !hasPreparedFor
                    ? "Add a client name to share itinerary PDF"
                    : quotePdfMode === "share"
                    ? "Preparing itinerary PDF"
                    : "Share itinerary PDF"
                }
                title="Share itinerary PDF"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#ff8912] px-3 text-xs font-semibold text-[#0b1b33] transition-all hover:bg-[#f07c05] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#e4eaf2] disabled:text-[#8a99ae]"
              >
                {quotePdfMode === "share" ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Preparing
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" />
                    Share PDF
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={copyCombinedQuote}
                disabled={!selectionComplete || !hasPreparedFor}
                aria-label={
                  !hasPreparedFor
                    ? "Add a client name to copy quote"
                    : copiedQuote
                      ? "Quote copied"
                      : "Copy quote"
                }
                title={copiedQuote ? "Quote copied" : "Copy quote"}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d2dce9] bg-white text-[#002a62] transition-all hover:bg-[#edf2f8] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {copiedQuote ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {quotePdfNotice && (
        <div
          key={quotePdfNotice.id}
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed inset-x-4 bottom-[calc(7rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-md rounded-xl px-4 py-3 text-center text-xs font-semibold shadow-xl lg:bottom-6 ${
            quotePdfNotice.kind === "error"
              ? "bg-red-600 text-white"
              : "bg-[#0b1b33] text-white"
          }`}
        >
          {quotePdfNotice.message}
        </div>
      )}

      <PortalFooter />
    </div>
  );
}

// ─── Date range picker ────────────────────────────────────

function DatePickerPanel({
  field,
  viewMonth,
  tripType,
  outboundDate,
  returnDate,
  onShiftMonth,
  onSelectDate,
  onClose,
}: {
  field: "depart" | "return";
  viewMonth: Date;
  tripType: "round" | "oneway";
  outboundDate: string;
  returnDate: string;
  onShiftMonth: (delta: number) => void;
  onSelectDate: (iso: string) => void;
  onClose: () => void;
}) {
  const todayIso = getTodayISO();
  const currentMonth = getMonthStart(parseIsoDate(todayIso) ?? new Date());
  const canGoPrevious = viewMonth.getTime() > currentMonth.getTime();
  const months = [viewMonth, addMonths(viewMonth, 1)];

  return (
    <>
      <button
        type="button"
        aria-label="Close date picker"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 z-[65] bg-[#0b1b33]/25 sm:hidden"
      />
      <div
        id="flight-date-picker"
        role="dialog"
        aria-label={field === "return" ? "Return date picker" : "Outbound date picker"}
        className="fixed bottom-3 left-3 right-3 z-[70] max-h-[85vh] overflow-y-auto rounded-2xl border border-[#e3e9f2] bg-white p-4 text-[#0b1b33] shadow-[0_24px_60px_-18px_rgba(11,27,51,0.45)] sm:absolute sm:bottom-auto sm:left-0 sm:right-auto sm:top-full sm:z-[60] sm:mt-2 sm:max-h-none sm:w-[640px] sm:max-w-[calc(100vw-2rem)] sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[17px] font-semibold">
              {field === "return" ? "Return date" : "Outbound date"}
            </p>
            <p className="mt-1 text-xs text-[#566a84]">
              {field === "return"
                ? "Choose a date after your outbound flight."
                : "Pick your departure date, then your return."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close date picker"
            className="rounded-full p-2 text-[#566a84] transition-colors hover:bg-[#f5f7fb] hover:text-[#002a62]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onShiftMonth(-1)}
            disabled={!canGoPrevious}
            aria-label="Previous month"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#566a84] transition-colors hover:bg-[#f5f7fb] disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="grid flex-1 grid-cols-1 gap-6 text-center sm:grid-cols-2">
            <p className="text-sm font-semibold">{formatMonthLabel(months[0])}</p>
            <p className="hidden text-sm font-semibold sm:block">
              {formatMonthLabel(months[1])}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onShiftMonth(1)}
            aria-label="Next month"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#566a84] transition-colors hover:bg-[#f5f7fb]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {months.map((month, monthIndex) => (
            <div
              key={month.toISOString()}
              className={monthIndex === 1 ? "hidden sm:block" : ""}
            >
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[#8a99ae]">
                {CALENDAR_WEEKDAYS.map((weekday) => (
                  <span key={weekday} className="py-1">
                    {weekday}
                  </span>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {getCalendarDays(month).map((day, dayIndex) => {
                  if (!day) {
                    return (
                      <span
                        key={dayIndex}
                        aria-hidden="true"
                        className="h-10"
                      />
                    );
                  }

                  const iso = toLocalIsoDate(day);
                  const disabled =
                    iso < todayIso ||
                    (field === "return" && iso < outboundDate);
                  const isStart = iso === outboundDate;
                  const isEnd =
                    tripType === "round" && !!returnDate && iso === returnDate;
                  const inRange =
                    tripType === "round" &&
                    !!outboundDate &&
                    !!returnDate &&
                    iso > outboundDate &&
                    iso < returnDate;
                  const isSelected = isStart || isEnd;
                  const isToday = iso === todayIso;

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => onSelectDate(iso)}
                      disabled={disabled}
                      aria-pressed={isSelected}
                      aria-current={isToday ? "date" : undefined}
                      title={isToday ? "Today" : undefined}
                      className={`flex h-10 w-full items-center justify-center rounded-full text-[13px] font-medium transition-colors ${
                        isSelected
                          ? "bg-[#002a62] text-white shadow-sm"
                          : inRange
                            ? "bg-[#e9f0f8] text-[#002a62] hover:bg-[#dfe9f5]"
                            : disabled
                              ? "cursor-not-allowed text-[#c5cfdd]"
                              : "text-[#0b1b33] hover:bg-[#f1f5fb]"
                      } ${
                        isToday && !isSelected
                          ? "ring-1 ring-inset ring-[#ff8912]"
                          : ""
                      }`}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-3 flex items-center gap-2 text-[11px] text-[#566a84]">
          <span className="h-2 w-2 rounded-full bg-[#ff8912]" />
          Today
          <span className="mx-1 h-3 w-px bg-[#e3e9f2]" />
          {field === "return"
            ? "Return dates before your outbound date are disabled."
            : tripType === "round"
              ? "Select an outbound date to continue to the return date."
              : "Select your travel date."}
        </p>
      </div>
    </>
  );
}

// ─── Passenger stepper ────────────────────────────────────

function PassengerStepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const lowerLabel = label.toLowerCase();

  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold leading-tight sm:text-sm">
          {label}
        </p>
        <p className="mt-0.5 text-[11px] leading-snug text-[#566a84]">
          {hint}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(value - 1)}
          disabled={value <= min}
          aria-label={`Decrease ${lowerLabel}`}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#dce5f0] text-[#002a62] transition-colors hover:bg-[#f5f7fb] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span
          className="w-6 text-center text-sm font-semibold tabular-nums"
          aria-live="polite"
        >
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={`Increase ${lowerLabel}`}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#dce5f0] text-[#002a62] transition-colors hover:bg-[#f5f7fb] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Results controls ─────────────────────────────────────

const FLIGHT_SORTS: { value: FlightSortOption; label: string }[] = [
  { value: "best", label: "Best price" },
  { value: "fastest", label: "Fastest" },
  { value: "cheapest", label: "Cheapest" },
];

function FlightSort({
  sortBy,
  onChange,
}: {
  sortBy: FlightSortOption;
  onChange: (value: FlightSortOption) => void;
}) {
  return (
    <div
      className="mt-5 flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Sort flights"
    >
      {FLIGHT_SORTS.map((option) => {
        const active = sortBy === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
              active
                ? "border-[#002a62] bg-[#002a62] text-white"
                : "border-[#e3e9f2] bg-white text-[#0b1b33] hover:bg-[#f5f7fb]"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Selection summary ────────────────────────────────────

function SelectedLegSummary({
  itinerary,
  date,
  tag,
}: {
  itinerary: FlightItinerary;
  date: string;
  tag: string;
}) {
  const first = itinerary.flights[0];
  const last = itinerary.flights[itinerary.flights.length - 1];

  if (!first || !last) return null;

  return (
    <div className="mt-3 rounded-xl border border-[#dce5f0] bg-white/70 p-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#566a84]">
        {tag}
      </p>
      <p className="mt-1 text-[13px] font-semibold leading-snug">
        {first.airline} {first.flight_number}
        <span className="font-normal text-[#566a84]">
          {" "}
          · {formatDateShort(date)}
        </span>
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-1 text-[12px] leading-relaxed text-[#566a84]">
        <span>
          {formatTime24(first.departure_airport.time)}{" "}
          {airportLabel(first.departure_airport.id)}
        </span>
        <ArrowRight className="h-3 w-3 shrink-0" />
        <span>
          {formatTime24(last.arrival_airport.time)}{" "}
          {airportLabel(last.arrival_airport.id)}
        </span>
      </p>
    </div>
  );
}

function SelectionPanel({
  tripType,
  selectedOutbound,
  selectedReturn,
  combinedFinal,
  calcFinalPrice,
  outboundDate,
  returnDate,
  copiedQuote,
  returnLoading,
  travellerCount,
  adults,
  childCount,
  infants,
  cabinClass,
  onCopy,
  preparedFor,
  onPreparedForChange,
  quotePdfMode,
  onSharePdf,
  onDownloadPdf,
}: {
  tripType: "round" | "oneway";
  selectedOutbound: FlightItinerary | null;
  selectedReturn: FlightItinerary | null;
  combinedFinal: { premium: number; total: number; rate: number };
  calcFinalPrice: (base: number) => { premium: number; total: number; rate: number };
  outboundDate: string;
  returnDate: string;
  copiedQuote: boolean;
  returnLoading: boolean;
  travellerCount: number;
  adults: string;
  childCount: string;
  infants: string;
  cabinClass: CabinClass;
  onCopy: () => void;
  preparedFor: string;
  onPreparedForChange: (value: string) => void;
  quotePdfMode: "share" | "download" | null;
  onSharePdf: () => void;
  onDownloadPdf: () => void;
}) {
  const isRound = tripType === "round";
  const complete =
    !!selectedOutbound && (!isRound || !!selectedReturn);
  const hasPreparedFor = preparedFor.trim().length > 0;

  return (
    <aside className="h-fit rounded-2xl border border-[#e3e9f2] bg-[#f5f7fb] p-5 lg:sticky lg:top-6">
      <h2 className="text-[17px] font-semibold">Your selection</h2>

      {!selectedOutbound ? (
        <>
          <p className="mt-2 text-sm leading-relaxed text-[#566a84]">
            Choose a flight to see the client-ready price.
          </p>
          <div className="mt-4 rounded-xl border border-dashed border-[#cbd6e6] bg-white/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#566a84]">
              How it works
            </p>
            <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#566a84]">
              <li>1. Pick an outbound fare.</li>
              <li>2. Add a return if you need one.</li>
              <li>3. Add the client&apos;s name and share the quote.</li>
            </ol>
          </div>
        </>
      ) : (
        <>
          <SelectedLegSummary
            itinerary={selectedOutbound}
            date={outboundDate}
            tag="Outbound"
          />

          {isRound && selectedReturn && (
            <SelectedLegSummary
              itinerary={selectedReturn}
              date={returnDate}
              tag="Return"
            />
          )}

          {isRound && !selectedReturn && (
            <div className="mt-3 rounded-xl border border-dashed border-[#cbd6e6] bg-white/60 p-3 text-xs leading-relaxed text-[#566a84]">
              {returnLoading
                ? "Loading matching return flights…"
                : "Select a round-trip option to see the final price."}
            </div>
          )}

          <div className="mt-4">
            <label
              htmlFor="quote-prepared-for"
              className="block text-[11px] font-semibold text-[#566a84]"
            >
              Prepared for{" "}
              <span className="text-[#d45d00]" aria-hidden="true">
                *
              </span>
            </label>
            <Input
              id="quote-prepared-for"
              value={preparedFor}
              onChange={(event) => onPreparedForChange(event.target.value)}
              placeholder="Client name"
              maxLength={80}
              autoComplete="off"
              required
              aria-required="true"
              aria-describedby="quote-prepared-for-hint"
              className="mt-1.5 h-10 rounded-xl border-[#d2dce9] bg-white px-3 py-2 text-sm text-[#0b1b33] shadow-none placeholder:text-[#8a99ae] focus-visible:border-[#ff8912] focus-visible:ring-[#ff8912]/20"
            />
            <p
              id="quote-prepared-for-hint"
              className="mt-1.5 text-[10px] leading-relaxed text-[#566a84]"
            >
              {hasPreparedFor
                ? "Shown on the PDF and copied quote."
                : "Required before you copy, share or download this quote."}
            </p>
          </div>

          <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#dbe3ee] pt-4">
            <span className="text-sm font-semibold">
              {isRound && selectedOutbound && !selectedReturn
                ? "Estimated total"
                : "Total"}
            </span>
            <span className="text-[26px] font-bold leading-none tracking-tight">
              US${combinedFinal.total.toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            onClick={onSharePdf}
            disabled={!complete || !hasPreparedFor || quotePdfMode !== null}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ff8912] px-4 text-sm font-semibold text-[#0b1b33] transition-all hover:bg-[#f07c05] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#e4eaf2] disabled:text-[#8a99ae]"
          >
            {quotePdfMode === "share" ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Preparing PDF…
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                Share itinerary PDF
              </>
            )}
          </button>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCopy}
              disabled={!complete || !hasPreparedFor}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#d2dce9] bg-white px-2 text-[11px] font-semibold text-[#002a62] transition-all hover:bg-[#edf2f8] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copiedQuote ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy quote
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={!complete || !hasPreparedFor || quotePdfMode !== null}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#d2dce9] bg-white px-2 text-[11px] font-semibold text-[#002a62] transition-all hover:bg-[#edf2f8] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {quotePdfMode === "download" ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Preparing…
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </>
              )}
            </button>
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-[#566a84]">
            {travellerCount === 1
              ? "Total price for 1 traveller"
              : `Total price for ${travellerCount} travellers`}
            , including taxes and service fees.
          </p>

          {isRound && selectedOutbound && selectedReturn && (
            <CombinedBookingOptions
              key={`${itineraryKey(selectedOutbound)}-${itineraryKey(selectedReturn)}-${adults}-${childCount}-${infants}-${cabinClass}`}
              outbound={selectedOutbound}
              returnFlight={selectedReturn}
              adults={adults}
              childCount={childCount}
              infants={infants}
              cabinClass={cabinClass}
              calcFinalPrice={calcFinalPrice}
            />
          )}
        </>
      )}
    </aside>
  );
}

// ─── Portal footer ────────────────────────────────────────

function PortalFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-[#002a62] text-white">
      <div className="mx-auto max-w-[1180px] px-4 pb-7 pt-11 sm:px-6 xl:px-0">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr]">
          <div>
            <p className="text-[17px] font-semibold">Arc Travel &amp; Tours</p>
            <p className="mt-2 text-[13px] text-white/60">
              Belgravia, Harare · Zimbabwe
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-white/80">
              info@arctravel.co.zw
              <br />
              +263 78 657 7594
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
              Explore
            </p>
            <div className="mt-3 flex flex-col items-start gap-2 text-[13px] text-white/80">
              <a
                href="https://arctravel.co.zw/destinations"
                className="transition-colors hover:text-white"
              >
                Destinations
              </a>
              <a
                href="https://arctravel.co.zw/services/car-rentals"
                className="transition-colors hover:text-white"
              >
                Car hire
              </a>
              <a
                href="https://arctravel.co.zw/services/visa-assistance"
                className="transition-colors hover:text-white"
              >
                Visas
              </a>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
              Company
            </p>
            <div className="mt-3 flex flex-col items-start gap-2 text-[13px] text-white/80">
              <a
                href="https://arctravel.co.zw/about"
                className="transition-colors hover:text-white"
              >
                About us
              </a>
              <a
                href="https://arctravel.co.zw/contact"
                className="transition-colors hover:text-white"
              >
                Contact
              </a>
              <a
                href="/staff/login?redirect=%2Fstaff%2Fflight-pricing"
                className="transition-colors hover:text-white"
              >
                Staff sign in
              </a>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2 border-t border-white/15 pt-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Arc Travel &amp; Tours</p>
          <p>Flights · Visas · Car hire · Stays</p>
        </div>
      </div>
    </footer>
  );
}

// ─── Airport Input (autocomplete) ────────────────────────

function AirportInput({
  value,
  onChange,
  id,
  ariaLabel,
  menuAlign = "left",
}: {
  value: string;
  onChange: (v: string) => void;
  id?: string;
  ariaLabel?: string;
  menuAlign?: "left" | "right";
}) {
  const [focused, setFocused] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const airport = airportForCode(value);
  const displayValue = focused
    ? inputValue
    : airport
      ? `${airport.city} (${airport.code})`
      : value;

  const filtered = focused
    ? COMMON_AIRPORTS.filter(
        (a) =>
          a.code.toLowerCase().includes(inputValue.toLowerCase()) ||
          a.city.toLowerCase().includes(inputValue.toLowerCase()) ||
          a.name.toLowerCase().includes(inputValue.toLowerCase())
      ).slice(0, 8)
    : [];

  return (
    <div className="relative">
      <Input
        id={id}
        aria-label={ariaLabel}
        role="combobox"
        aria-expanded={focused && filtered.length > 0}
        autoComplete="off"
        spellCheck={false}
        value={displayValue}
        onChange={(e) => {
          setInputValue(e.target.value.toUpperCase());
          onChange(e.target.value.toUpperCase());
        }}
        onFocus={() => {
          setInputValue(value);
          setFocused(true);
        }}
        onBlur={() => setTimeout(() => setFocused(false), 200)}
        placeholder="City or code"
        className="h-6 w-full truncate border-0 bg-transparent p-0 text-[14px] font-semibold text-[#0b1b33] shadow-none placeholder:font-normal placeholder:text-[#8a99ae] focus-visible:border-0 focus-visible:ring-0 sm:text-[16px]"
      />
      {filtered.length > 0 && (
        <div
          role="listbox"
          aria-label="Airport matches"
          className={`absolute top-full z-[70] mt-2 w-full max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#e3e9f2] bg-white shadow-[0_24px_60px_-18px_rgba(11,27,51,0.35)] sm:w-[380px] ${
            menuAlign === "right" ? "right-0" : "left-0"
          }`}
        >
          {filtered.map((airport) => {
            const isCurrent = airport.code === value.toUpperCase();
            return (
            <button
              key={airport.code}
              type="button"
              role="option"
              aria-selected={isCurrent}
              onMouseDown={(event) => {
                event.preventDefault();
                setInputValue(airport.code);
                onChange(airport.code);
                setFocused(false);
              }}
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#f7faff] focus-visible:bg-[#f7faff] focus-visible:outline-none ${
                isCurrent ? "bg-[#f7faff]" : ""
              }`}
            >
              <MapPin className="h-5 w-5 shrink-0 text-[#8a99ae]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium text-[#0b1b33]">
                  {airport.city}, {airport.country}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-[#566a84]">
                  {airport.name}
                </span>
              </span>
              <span className="shrink-0 text-xs font-semibold tracking-[0.08em] text-[#566a84]">
                {airport.code}
              </span>
            </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Flight Card ─────────────────────────────────────────

function FlightLegRow({
  itinerary,
  label,
}: {
  itinerary: FlightItinerary;
  label?: string;
}) {
  const first = itinerary.flights[0];
  const last = itinerary.flights[itinerary.flights.length - 1];

  if (!first || !last) {
    return (
      <div className="px-4 py-6 text-sm text-[#566a84] sm:px-5">
        Flight details unavailable.
      </div>
    );
  }

  const stopCount = Math.max(itinerary.flights.length - 1, 0);
  const layoverCodes = itinerary.layovers
    .map((layover) => layover.id)
    .filter(Boolean)
    .join(" · ");
  const flightNumbers = itinerary.flights
    .map((flight) => flight.flight_number)
    .filter(Boolean)
    .join(" · ");
  const departureDate = formatDateField(
    first.departure_airport.time?.split(" ")[0] || ""
  );
  const arrivalDate = formatDateField(
    last.arrival_airport.time?.split(" ")[0] || ""
  );
  const stopText =
    stopCount === 0
      ? "Direct"
      : `${stopCount} stop${stopCount > 1 ? "s" : ""}${
          layoverCodes ? ` · ${layoverCodes}` : ""
        }`;

  return (
    <div className="px-4 py-4 sm:px-5 sm:py-5">
      {label && (
        <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#8a99ae]">
          {label}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[190px_minmax(0,1fr)] lg:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5f7fb] p-1.5 ring-1 ring-[#e8eef5]">
            {first.airline_logo || itinerary.airline_logo ? (
              <Image
                src={first.airline_logo || itinerary.airline_logo}
                alt={first.airline}
                fill
                sizes="40px"
                unoptimized
                className="object-contain"
              />
            ) : (
              <Plane className="h-5 w-5 text-[#8a99ae]" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-[#566a84]">
              {first.airline || "Unknown airline"}
            </p>
            <p className="mt-0.5 text-[11px] text-[#566a84]">
              {first.travel_class || "Economy"} Class
            </p>
            <p className="mt-1 truncate text-[10px] text-[#8a99ae]">
              {flightNumbers}
            </p>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-start gap-3">
            <div className="shrink-0">
              <p className="text-[19px] font-bold leading-none tracking-tight text-[#0b1b33]">
                {formatTime24(first.departure_airport.time)}
              </p>
              <p className="mt-1 text-[11px] text-[#566a84]">{departureDate}</p>
            </div>

            <div className="min-w-0 flex-1 px-1">
              <p className="text-center text-[11px] text-[#566a84]">
                {formatDuration(itinerary.total_duration)}
              </p>
              <div
                className="relative my-1 h-4"
                aria-hidden="true"
              >
                <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#002a62]" />
                <span className="absolute left-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#002a62]" />
                <span className="absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#002a62]" />
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#002a62]">
                <span>{first.departure_airport.id || "---"}</span>
                <span
                  className={`truncate text-center text-[10px] font-medium ${
                    stopCount === 0 ? "text-[#27875a]" : "text-[#566a84]"
                  }`}
                >
                  {stopText}
                  {itinerary.layovers.some((layover) => layover.overnight) &&
                    " · overnight"}
                </span>
                <span>{last.arrival_airport.id || "---"}</span>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[19px] font-bold leading-none tracking-tight text-[#0b1b33]">
                {formatTime24(last.arrival_airport.time)}
              </p>
              <p className="mt-1 text-[11px] text-[#566a84]">{arrivalDate}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FlightCard({
  itinerary,
  pairedOutbound,
  expanded,
  onToggle,
  calcFinalPrice,
  selected,
  onSelect,
  tripType,
  adults,
  childCount,
  infants,
  cabinClass,
  priceUnit = "per person",
}: {
  itinerary: FlightItinerary;
  pairedOutbound?: FlightItinerary | null;
  expanded: boolean;
  onToggle: () => void;
  calcFinalPrice: (base: number) => { premium: number; total: number; rate: number };
  selected: boolean;
  onSelect: () => void;
  tripType?: "round" | "oneway";
  adults: string;
  childCount: string;
  infants: string;
  cabinClass: CabinClass;
  priceUnit?: string;
}) {
  const basePrice = itinerary.price ?? 0;
  const final = calcFinalPrice(basePrice);
  const isRoundTrip = tripType === "round";
  const legs = pairedOutbound
    ? [
        { itinerary: pairedOutbound, label: "Outbound" },
        { itinerary, label: "Return" },
      ]
    : [
        {
          itinerary,
          label: isRoundTrip ? "Outbound" : undefined,
        },
      ];
  const detailsLinkItinerary = pairedOutbound || itinerary;

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-white transition-all duration-200 ${
        selected
          ? "border-[#ff8912] ring-2 ring-[#ff8912]/25 shadow-md"
          : "border-[#e3e9f2] hover:border-[#c8d3e2] hover:shadow-md"
      }`}
    >
      <div className="flex flex-col xl:flex-row">
        <div className="min-w-0 flex-1 divide-y divide-[#e9eef5]">
          {legs.map((leg, index) => (
            <FlightLegRow
              key={`${index}-${itineraryKey(leg.itinerary)}`}
              itinerary={leg.itinerary}
              label={leg.label}
            />
          ))}
        </div>

        <div className="flex justify-end border-t border-[#e9eef5] px-4 py-3 sm:px-5 xl:w-[152px] xl:shrink-0 xl:flex-col xl:justify-start xl:border-l xl:border-t-0 xl:px-4 xl:py-5">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            className="flex min-h-10 items-center gap-2.5 text-left xl:w-full xl:flex-col xl:items-start xl:gap-2"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#dce5f0] bg-white text-[#002a62] shadow-sm">
              <Info className="h-4 w-4" />
            </span>
            <span className="text-xs font-medium leading-snug text-[#245b9c] sm:text-[13px]">
              {expanded
                ? "Hide details about the flight"
                : "More details about the flight"}
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-[#e9eef5] bg-[#fbfcfe] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {isRoundTrip ? "Round-trip fare" : "Total fare"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#566a84]">
            Includes taxes &amp; service fees
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="text-left sm:text-right">
            <p className="whitespace-nowrap text-[23px] font-bold leading-none tracking-tight text-[#0b1b33]">
              US${final.total.toFixed(2)}
            </p>
            <p className="mt-1 text-[10px] text-[#566a84]">{priceUnit}</p>
          </div>
          <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className={`inline-flex h-11 min-w-[110px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all active:scale-95 sm:text-sm ${
              selected
                ? "bg-[#002a62] text-white shadow-md"
                : "bg-[#ff8912] text-[#0b1b33] hover:bg-[#f07c05]"
            }`}
          >
            {selected ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Selected
              </>
            ) : (
              "Select flight"
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-[#e9eef5] px-4 py-4 sm:px-5">
          <div className="space-y-5">
            {legs.map((leg, index) => (
              <div key={`${index}-${itineraryKey(leg.itinerary)}`}>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a99ae]">
                  {leg.label || "Flight"}
                </p>
                <SegmentList
                  flights={leg.itinerary.flights}
                  layovers={leg.itinerary.layovers}
                />
              </div>
            ))}

            {itinerary.return_flights &&
              itinerary.return_flights.flights.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a99ae]">
                      Return
                    </p>
                    <span className="ml-auto text-[10px] text-[#566a84]">
                      {formatDuration(itinerary.return_flights.total_duration)}
                    </span>
                  </div>
                  <SegmentList
                    flights={itinerary.return_flights.flights}
                    layovers={itinerary.return_flights.layovers}
                  />
                </div>
              )}
          </div>

          {itinerary.carbon_emissions && (
            <div className="mt-4 rounded-xl border border-green-200/60 bg-gradient-to-r from-green-50 to-green-50/50 px-4 py-3 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-green-100">
                  <span className="text-xs">🌱</span>
                </div>
                <p className="text-xs text-green-700">
                  <span className="font-medium">
                    {(itinerary.carbon_emissions.this_flight / 1000).toFixed(0)} kg
                    CO₂
                  </span>
                  {itinerary.carbon_emissions.difference_percent !== 0 && (
                    <span>
                      {" · "}
                      {itinerary.carbon_emissions.difference_percent > 0
                        ? "+"
                        : ""}
                      {itinerary.carbon_emissions.difference_percent}% vs typical
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}

          {tripType === "oneway" && (
            <BookingOptionsInline
              itinerary={itinerary}
              tripType="oneway"
              adults={adults}
              childCount={childCount}
              infants={infants}
              cabinClass={cabinClass}
              calcFinalPrice={calcFinalPrice}
            />
          )}

          <div className="mt-4 flex justify-end">
            <a
              href={googleFlightsUrl(detailsLinkItinerary)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[#566a84] underline underline-offset-2 transition-colors hover:text-[#002a62]"
            >
              <ExternalLink className="h-3 w-3" />
              View on Google Flights
            </a>
          </div>
        </div>
      )}
    </article>
  );
}

// ─── Segment List (shared: outbound + return legs) ───────

function SegmentList({
  flights,
  layovers,
}: {
  flights: FlightSegment[];
  layovers: Layover[];
}) {
  return (
    <>
      {flights.map((segment, si) => (
        <div key={si} className="mb-3 last:mb-0">
          <div className="flex items-start gap-3">
            {/* Timeline dot */}
            <div className="flex flex-col items-center">
              <div className={`h-2.5 w-2.5 shrink-0 rounded-full ${si === 0 ? "bg-primary" : "bg-border"}`} />
              {si < flights.length - 1 && <div className="mt-0.5 h-full min-h-[3rem] w-px bg-gradient-to-b from-primary/30 to-border" />}
            </div>

            {/* Segment details */}
            <div className="flex-1 min-w-0 pb-2">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-foreground">
                  {segment.airline} {segment.flight_number}
                </p>
                {segment.airplane && (
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {segment.airplane}
                  </span>
                )}
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg bg-muted/30 p-2.5 text-xs">
                <div className="flex items-center gap-1.5">
                  <PlaneTakeoff className="h-3 w-3 text-muted-foreground shrink-0" />
                  <span>
                    <span className="font-semibold text-foreground">{segment.departure_airport.id}</span>
                    <span className="text-muted-foreground"> {formatTime(segment.departure_airport.time)}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <PlaneLanding className="h-3 w-3 text-muted-foreground shrink-0" />
                  <span>
                    <span className="font-semibold text-foreground">{segment.arrival_airport.id}</span>
                    <span className="text-muted-foreground"> {formatTime(segment.arrival_airport.time)}</span>
                  </span>
                </div>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDuration(segment.duration)}
                </span>
                <span>{segment.travel_class}</span>
                {segment.legroom && <span>{segment.legroom} legroom</span>}
              </div>

              {/* Flight amenities */}
              {segment.extensions && segment.extensions.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {segment.extensions.map((ext, ei) => {
                    const icon = getExtIcon(ext);
                    return (
                      <span
                        key={ei}
                        className="inline-flex items-center gap-0.5 rounded-md border border-border/60 bg-white px-1.5 py-0.5 text-[10px] text-muted-foreground shadow-sm"
                        title={ext}
                      >
                        {icon && <span className="mr-0.5">{icon}</span>}
                        {ext.split(":")[0].trim()}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Flags */}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {segment.overnight && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-amber-50 to-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700 shadow-sm">
                    🌙 Red-eye / Overnight
                  </span>
                )}
                {segment.often_delayed_by_over_30_min && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-red-50 to-red-100 px-2 py-0.5 text-[10px] font-medium text-red-700 shadow-sm">
                    ⚠️ Often delayed
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Layover between this segment and next */}
          {si < flights.length - 1 && layovers[si] && (
            <div className="ml-3 mt-1.5 flex items-center gap-2.5 rounded-xl border border-amber-200/60 bg-gradient-to-r from-amber-50 to-amber-50/50 px-4 py-2.5 shadow-sm">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100">
                <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              </div>
              <div>
                <p className="text-xs font-medium text-amber-800">
                  Layover at {layovers[si].name}
                </p>
                <p className="text-[11px] text-amber-600">
                  {formatDuration(layovers[si].duration)}
                  {layovers[si].overnight ? " · Overnight layover" : ""}
                </p>
              </div>
            </div>
          )}
        </div>
      ))}
    </>
  );
}

// ─── Booking Options Section ────────────────────────────

function BookingOptionsInline({
  itinerary,
  tripType,
  adults,
  childCount,
  infants,
  cabinClass,
  calcFinalPrice,
}: {
  itinerary: FlightItinerary;
  tripType?: "round" | "oneway";
  adults: string;
  childCount: string;
  infants: string;
  cabinClass: CabinClass;
  calcFinalPrice: (base: number) => { premium: number; total: number; rate: number };
}) {
  const [options, setOptions] = useState<BookingOption[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState(false);

  const firstFlight = itinerary.flights[0];
  const lastFlight = itinerary.flights[itinerary.flights.length - 1];
  const isRoundTrip = tripType === "round";

  const fetchOptions = useCallback(async () => {
    if (options) {
      setShow(!show);
      return;
    }

    setLoading(true);
    setError(null);

    const segs = itinerary.flights;
    const from = firstFlight?.departure_airport.id || "";
    const to = lastFlight?.arrival_airport.id || "";
    const outDate = firstFlight?.departure_airport.time?.split(" ")[0] || "";

    let selectedFlights: { outbound: SelectedFlightLeg[] };
    let params: URLSearchParams;

    if (isRoundTrip) {
      // SerpAPI's type=1 doesn't return return flight data — only the combined price.
      // Fall back to one-way booking options for the outbound flight.
      selectedFlights = {
        outbound: segs.map((f) => ({
          departure_id: f.departure_airport.id,
          arrival_id: f.arrival_airport.id,
          flight_number: f.flight_number.replace(/\s/g, ""),
          date: f.departure_airport.time.split(" ")[0],
        })),
      };
      params = new URLSearchParams({
        departure_id: from,
        arrival_id: to,
        outbound_date: outDate,
        type: "2",
        currency: "USD",
        hl: "en",
        adults,
        selected_flights_json: JSON.stringify(selectedFlights),
      });
    } else {
      selectedFlights = {
        outbound: segs.map((f) => ({
          departure_id: f.departure_airport.id,
          arrival_id: f.arrival_airport.id,
          flight_number: f.flight_number.replace(/\s/g, ""),
          date: f.departure_airport.time.split(" ")[0],
        })),
      };
      params = new URLSearchParams({
        departure_id: from,
        arrival_id: to,
        outbound_date: outDate,
        type: "2",
        currency: "USD",
        hl: "en",
        adults,
        selected_flights_json: JSON.stringify(selectedFlights),
      });
    }

    addPassengerParams(params, adults, childCount, infants, cabinClass);

    try {
      const res = await fetch(`/api/staff/flight-booking-options?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to load booking options");
        setShow(true);
        return;
      }

      setOptions(data.booking_options || []);
      setShow(true);
    } catch {
      setError("Network error");
      setShow(true);
    } finally {
      setLoading(false);
    }
  }, [
    itinerary,
    firstFlight,
    lastFlight,
    isRoundTrip,
    adults,
    childCount,
    infants,
    cabinClass,
    options,
    show,
  ]);

  return (
    <div className="mt-3">
      <button
        onClick={fetchOptions}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-white px-3 py-1.5 text-xs font-medium text-foreground shadow-sm transition-all hover:border-primary/20 hover:bg-primary/[0.02] hover:shadow disabled:opacity-50 active:scale-[0.97]"
      >
        {loading ? (
          <><RefreshCw className="h-3 w-3 animate-spin" /> Loading...</>
        ) : show ? (
          <><ChevronUp className="h-3 w-3" /> Hide booking options</>
        ) : (
          <><Building2 className="h-3 w-3" /> Show booking options</>
        )}
      </button>

      {show && (
        <div className="mt-2">
          {error && (
            <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-600">{error}</div>
          )}

          {options && options.length === 0 && !error && (
            <div className="rounded-lg border border-dashed border-border/60 px-3 py-3 text-xs text-center text-muted-foreground">
              No booking options found.
            </div>
          )}

          {options && options.length > 0 && (
            <div className="grid gap-2">
              {options.map((opt, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-white px-3.5 py-2.5 shadow-sm transition-all hover:shadow-md hover:border-primary/20"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {opt.airline_logos?.[0] && (
                      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted p-1">
                        <Image
                          src={opt.airline_logos[0]}
                          alt={opt.book_with}
                          fill
                          sizes="32px"
                          className="object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {opt.book_with}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {opt.option_title}
                        {opt.extensions?.length > 0 && ` · ${opt.extensions[0]}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-primary">
                      {opt.price != null
                        ? `US$${calcFinalPrice(opt.price).total.toFixed(2)}`
                        : "Price unavailable"}
                    </span>
                    {opt.booking_url && (
                      <a
                        href={opt.booking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-primary to-[#003d7a] px-2.5 py-1.5 text-[10px] font-medium text-white shadow-sm transition-all hover:shadow-md active:scale-95"
                      >
                        Book <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Baggage info */}
          {options?.some((o) => o.baggage_prices?.length > 0) && (
            <div className="mt-1.5 rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-blue-50/50 px-3 py-2">
              <p className="text-[10px] text-blue-700 font-medium">
                💼 Baggage: {options.find((o) => o.baggage_prices?.length > 0)?.baggage_prices.join(" · ")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Combined Booking Options (round trip) ────────────────

function CombinedBookingOptions({
  outbound,
  returnFlight,
  adults,
  childCount,
  infants,
  cabinClass,
  calcFinalPrice,
}: {
  outbound: FlightItinerary;
  returnFlight: FlightItinerary;
  adults: string;
  childCount: string;
  infants: string;
  cabinClass: CabinClass;
  calcFinalPrice: (base: number) => { premium: number; total: number; rate: number };
}) {
  const [options, setOptions] = useState<BookingOption[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState(false);

  const fetchCombinedOptions = useCallback(async () => {
    if (options) {
      setShow(!show);
      return;
    }

    setLoading(true);
    setError(null);

    const selectedFlights = {
      outbound: outbound.flights.map((f) => ({
        departure_id: f.departure_airport.id,
        arrival_id: f.arrival_airport.id,
        flight_number: f.flight_number.replace(/\s/g, ""),
        date: f.departure_airport.time.split(" ")[0],
      })),
      return: returnFlight.flights.map((f) => ({
        departure_id: f.departure_airport.id,
        arrival_id: f.arrival_airport.id,
        flight_number: f.flight_number.replace(/\s/g, ""),
        date: f.departure_airport.time.split(" ")[0],
      })),
    };

    const params = new URLSearchParams({
      departure_id: outbound.flights[0]?.departure_airport.id || "",
      // SerpAPI validates: top-level arrival_id must match the outbound's
      // final arrival (the destination), not the return's final arrival.
      arrival_id: outbound.flights[outbound.flights.length - 1]?.arrival_airport.id || "",
      outbound_date: outbound.flights[0]?.departure_airport.time?.split(" ")[0] || "",
      return_date: returnFlight.flights[0]?.departure_airport.time?.split(" ")[0] || "",
      type: "1",
      currency: "USD",
      hl: "en",
      adults,
      selected_flights_json: JSON.stringify(selectedFlights),
    });

    addPassengerParams(params, adults, childCount, infants, cabinClass);

    try {
      const res = await fetch(`/api/staff/flight-booking-options?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to load booking options");
        setShow(true);
        return;
      }

      setOptions(data.booking_options || []);
      setShow(true);
    } catch {
      setError("Network error");
      setShow(true);
    } finally {
      setLoading(false);
    }
  }, [
    outbound,
    returnFlight,
    adults,
    childCount,
    infants,
    cabinClass,
    options,
    show,
  ]);

  return (
    <div className="mt-4 border-t border-border/60 pt-4">
      <button
        onClick={fetchCombinedOptions}
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary/30 bg-gradient-to-r from-primary/[0.03] to-accent/[0.03] px-4 py-2.5 text-sm font-medium text-primary transition-all hover:border-primary/50 hover:bg-primary/[0.06] hover:shadow-sm disabled:opacity-50 active:scale-[0.99]"
      >
        {loading ? (
          <><RefreshCw className="h-4 w-4 animate-spin" /> Loading round-trip booking options...</>
        ) : show ? (
          <><ChevronUp className="h-4 w-4" /> Hide combined booking options</>
        ) : (
          <><Building2 className="h-4 w-4" /> Show combined booking options</>
        )}
      </button>

      {show && (
        <div className="mt-3">
          {error && (
            <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-600">{error}</div>
          )}

          {options && options.length === 0 && !error && (
            <div className="rounded-lg border border-dashed border-border/60 px-3 py-3 text-xs text-center text-muted-foreground">
              No combined booking options found.
            </div>
          )}

          {options && options.length > 0 && (
            <div className="grid gap-2">
              {options.map((opt, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-white px-3.5 py-2.5 shadow-sm transition-all hover:shadow-md hover:border-primary/20"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {opt.airline_logos?.[0] && (
                      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted p-1">
                        <Image
                          src={opt.airline_logos[0]}
                          alt={opt.book_with}
                          fill
                          sizes="32px"
                          className="object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {opt.book_with}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {opt.option_title}
                        {opt.extensions?.length > 0 && ` · ${opt.extensions[0]}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-primary">
                      {opt.price != null
                        ? `US$${calcFinalPrice(opt.price).total.toFixed(2)}`
                        : "Price unavailable"}
                    </span>
                    {opt.booking_url && (
                      <BookingButton url={opt.booking_url} postData={opt.post_data} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Baggage info */}
          {options?.some((o) => o.baggage_prices?.length > 0) && (
            <div className="mt-1.5 rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-blue-50/50 px-3 py-2">
              <p className="text-[10px] text-blue-700 font-medium">
                💼 Baggage: {options.find((o) => o.baggage_prices?.length > 0)?.baggage_prices.join(" · ")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Booking Button ──────────────────────────────────────

function BookingButton({ url, postData }: { url: string; postData?: string | null }) {
  const handleClick = () => {
    if (!postData) {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    // Google clk/f URLs need the post data submitted as a form POST
    // to trigger the redirect chain. Opening directly gets stuck at the clk/f page.
    const form = document.createElement("form");
    form.method = "POST";
    form.action = url;
    form.target = "_blank";
    form.style.display = "none";

    try {
      const params = new URLSearchParams(postData);
      for (const [key, value] of params) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value;
        form.appendChild(input);
      }
    } catch {
      // If parsing fails, just send raw postData
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "data";
      input.value = postData;
      form.appendChild(input);
    }

    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
  };

  return (
    <button
      onClick={handleClick}
      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-primary to-[#003d7a] px-2.5 py-1.5 text-[10px] font-medium text-white shadow-sm transition-all hover:shadow-md active:scale-95"
    >
      <ExternalLink className="h-2.5 w-2.5" /> Book
    </button>
  );
}

// ─── Contact info (for quote template) ───────────────────

const contactInfo = {
  phone: "078 657 7594",
};
