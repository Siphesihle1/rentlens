import type { NextConfig } from "next";

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  devIndicators: false,
  // The browser talks to Next.js on the same origin; /api/* is proxied to the
  // Effect API so cookies stay first-party and no CORS setup is needed in dev.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
