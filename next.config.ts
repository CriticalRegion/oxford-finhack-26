import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off on purpose: every route here serves live case state, so handlers and pages
  // use the plain `export const dynamic = "force-dynamic"` model.
  // The dev-mode badge sits over the phone page's bottom controls, so it is off.
  devIndicators: false,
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
