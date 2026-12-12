import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  devIndicators: false,
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: "/", destination: "/zh", permanent: false },
      { source: "/articles/:path*", destination: "/zh/articles/:path*", permanent: false },
    ];
  },
};

export default nextConfig;
