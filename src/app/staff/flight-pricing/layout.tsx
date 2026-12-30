import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Flight Pricing",
  description: "Arc Travel & Tours staff flight pricing tool.",
};

// Date defaults are relative to today, so this cannot be prebuilt statically.
export const dynamic = "force-dynamic";

export default function FlightPricingLayout({ children }: { children: ReactNode }) {
  return children;
}
