import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Flight Pricing",
  description: "Arc Travel & Tours staff flight pricing tool.",
};

export default function FlightPricingLayout({ children }: { children: ReactNode }) {
  return children;
}
