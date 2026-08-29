import type { NextConfig } from "next";

const galleryApiPublicUrl = new URL(process.env.GALLERY_API_PUBLIC_URL ?? process.env.GALLERY_API_URL ?? "http://127.0.0.1:4100");
const mediaPathname = `${galleryApiPublicUrl.pathname.replace(/\/$/, "")}/media/**`.replace(/^media/, "/media");

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: galleryApiPublicUrl.protocol.replace(":", "") as "http" | "https", hostname: galleryApiPublicUrl.hostname, port: galleryApiPublicUrl.port, pathname: mediaPathname }],
  },
};

export default nextConfig;
