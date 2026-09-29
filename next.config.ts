import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
