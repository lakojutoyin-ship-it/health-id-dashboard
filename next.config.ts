// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ✅ Ignore ESLint errors during build
  eslint: { ignoreDuringBuilds: true },

  // If you also get TypeScript errors, you can uncomment this:
  // typescript: { ignoreBuildErrors: true },

  // For loading external images
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "i.imgur.com" },
    ],
  },
};

export default nextConfig;
