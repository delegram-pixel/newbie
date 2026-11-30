import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  output: "export",
  trailingSlash: true,
  devIndicators: false,
};

export default nextConfig;
