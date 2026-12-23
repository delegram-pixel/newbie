import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  ...(process.env.NEXT_STANDALONE === "1" ? { output: "standalone" as const } : {}),
  trailingSlash: true,
  devIndicators: false,
};

export default nextConfig;
