import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
    ];
  },
};

export default nextConfig;
