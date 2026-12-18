import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is intentionally OFF. Every page in this tool is per-user
  // (session cookie) and must show the latest reviews, so there is no static
  // shell worth prerendering. Plain dynamic rendering keeps the data flow simple.
  cacheComponents: false,
  // Smaller client bundles for MUI icon / component barrel imports.
  experimental: {
    optimizePackageImports: ["@mui/material", "@mui/icons-material", "@mui/lab", "@mui/x-charts"],
  },
  poweredByHeader: false,
};

export default nextConfig;
