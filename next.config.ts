import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Local subdomain testing: map flights/dashboard.arctravel.co.zw to
  // 127.0.0.1 with Chrome's host-resolver-rules while keeping the same
  // Host header routing the production app uses.
  allowedDevOrigins: ["flights.arctravel.co.zw", "dashboard.arctravel.co.zw", "127.0.0.1"],
  // pdf-parse uses pdfjs-dist, which loads a worker file from its own package at
  // runtime. Bundling rewrites that path and breaks it — keep both external so
  // Node resolves them from node_modules.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/photo-*",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/wikipedia/commons/**",
      },
      {
        protocol: "https",
        hostname: "www.gstatic.com",
        pathname: "/flights/**",
      },
    ],
  },
};

export default nextConfig;
