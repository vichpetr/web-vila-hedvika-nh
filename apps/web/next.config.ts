import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["lucia", "@lucia-auth/adapter-sqlite", "qrcode-generator", "lightningcss"],
};

export default nextConfig;
