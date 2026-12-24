import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    // Administrators can paste arbitrary http(s) image URLs when creating
    // packages/categories, so allow remote hosts while still letting Next.js
    // optimize, resize and cache the images. Private network IPs remain blocked
    // by Next.js image optimization defaults.
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

    if (!apiUrl) return [];

    return [
      {
        source: "/api/packages",
        destination: `${apiUrl}/api/packages`,
      },
      {
        source: "/api/packages/:path*",
        destination: `${apiUrl}/api/packages/:path*`,
      },
      {
        source: "/api/categories",
        destination: `${apiUrl}/api/categories`,
      },
      {
        source: "/api/categories/:path*",
        destination: `${apiUrl}/api/categories/:path*`,
      },
      {
        source: "/api/bookings",
        destination: `${apiUrl}/api/bookings`,
      },
      {
        source: "/api/bookings/:path*",
        destination: `${apiUrl}/api/bookings/:path*`,
      },
      {
        source: "/api/admin",
        destination: `${apiUrl}/api/admin`,
      },
      {
        source: "/api/admin/:path*",
        destination: `${apiUrl}/api/admin/:path*`,
      },
      {
        source: "/api/manager-applications",
        destination: `${apiUrl}/api/manager-applications`,
      },
      {
        source: "/api/manager-applications/:path*",
        destination: `${apiUrl}/api/manager-applications/:path*`,
      },
      {
        source: "/api/payments",
        destination: `${apiUrl}/api/payments`,
      },
      {
        source: "/api/payments/:path*",
        destination: `${apiUrl}/api/payments/:path*`,
      },
      {
        source: "/api/contact",
        destination: `${apiUrl}/api/contact`,
      },
      {
        source: "/api/chat",
        destination: `${apiUrl}/api/chat`,
      },
      {
        source: "/api/chat/:path*",
        destination: `${apiUrl}/api/chat/:path*`,
      },
      {
        source: "/api/reviews",
        destination: `${apiUrl}/api/reviews`,
      },
      {
        source: "/api/reviews/:path*",
        destination: `${apiUrl}/api/reviews/:path*`,
      },
      {
        source: "/api/packages/:packageId/reviews",
        destination: `${apiUrl}/api/packages/:packageId/reviews`,
      },
    ];
  },
};

export default nextConfig;
