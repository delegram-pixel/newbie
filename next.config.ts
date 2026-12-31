import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  ...(process.env.NEXT_STANDALONE === "1" ? { output: "standalone" as const } : {}),
  trailingSlash: true,
  devIndicators: false,
  async redirects() {
    return [
      {
        source: "/official-world-record-attempt",
        destination: "/200-parenting-voices/",
        permanent: true,
      },
      {
        source: "/official-world-record-attempt/:path*",
        destination: "/200-parenting-voices/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
