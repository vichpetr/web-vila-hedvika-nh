import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["lucia", "@lucia-auth/adapter-sqlite", "qrcode-generator", "lightningcss", "@tailwindcss/oxide", "resend"],
};

export default nextConfig;
