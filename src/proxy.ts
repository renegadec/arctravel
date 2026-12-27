import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const STAFF_PASSWORD = process.env.STAFF_PASSWORD || "arctravel2026";
const STAFF_COOKIE = "staff_session";
const FLIGHTS_HOST = "flights.arctravel.co.zw";
const DASHBOARD_HOST = "dashboard.arctravel.co.zw";

function hostnameOnly(host: string) {
  // Strip a port, including the one in an IPv6 literal such as [::1]:3000.
  return host.replace(/:\d+$/, "").toLowerCase();
}

function hostMatches(host: string, target: string) {
  // Browsers include the port in the Host header during local development
  // (flights.arctravel.co.zw:3000). Compare hostnames only so the same
  // subdomain routing works in dev and in production.
  const hostname = hostnameOnly(host);
  return hostname === target || hostname === `www.${target}`;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") || "";
  const isFlightsSubdomain = hostMatches(host, FLIGHTS_HOST);
  const isDashboardSubdomain = hostMatches(host, DASHBOARD_HOST);
  const isLocalDev =
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(hostnameOnly(host));

  // Flight pricing lives on its own subdomain — send other hosts there.
  // In local development the direct /staff/flight-pricing URL is allowed so
  // the portal can be viewed without changing hosts or DNS.
  if (
    pathname === "/staff/flight-pricing" &&
    !isFlightsSubdomain &&
    !isLocalDev
  ) {
    return NextResponse.redirect("https://flights.arctravel.co.zw/", 308);
  }

  // ─── Subdomain routing ──────────────────────────────────
  // flights.* → the flight pricing tool; dashboard.* → the admin dashboard
  let effectivePath = pathname;

  if (isFlightsSubdomain && !pathname.startsWith("/staff")) {
    effectivePath = "/staff/flight-pricing";
  } else if (isDashboardSubdomain && !pathname.startsWith("/staff")) {
    effectivePath = "/staff/dashboard";
  }

  // ─── Auth protection ─────────────────────────────────────
  // Only protect staff paths
  if (!effectivePath.startsWith("/staff")) {
    return NextResponse.next();
  }

  // Allow login page without auth
  if (effectivePath === "/staff/login") {
    // If coming from flights subdomain, rewrite but don't protect login
    if (pathname !== effectivePath) {
      const url = new URL(effectivePath, request.url);
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  // Allow static files
  if (effectivePath.includes(".")) {
    return NextResponse.next();
  }

  // Check for valid session cookie
  const session = request.cookies.get(STAFF_COOKIE)?.value;

  if (session === STAFF_PASSWORD) {
    // Authenticated — rewrite to staff path if needed
    if (pathname !== effectivePath) {
      const url = new URL(effectivePath, request.url);
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  // Not authenticated — redirect to login
  // Preserve the original host so the user logs in on the same domain
  const loginUrl = new URL("/staff/login", request.url);
  loginUrl.searchParams.set("redirect", effectivePath);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/staff/:path*", "/"],
};
