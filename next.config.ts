import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off on purpose: every route here serves live case state, so handlers and pages
  // use the plain `export const dynamic = "force-dynamic"` model.
  outputFileTracingIncludes: {
    "/console": ["./devin/**/*"],
    "/api/skills/[id]/enable": ["./devin/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
