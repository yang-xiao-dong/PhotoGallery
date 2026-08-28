import type { NextConfig } from "next";

const galleryApiUrl = new URL(process.env.GALLERY_API_URL ?? "http://127.0.0.1:4100");

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: galleryApiUrl.protocol.replace(":", "") as "http" | "https", hostname: galleryApiUrl.hostname, port: galleryApiUrl.port, pathname: "/media/**" }],
  },
};

export default nextConfig;
