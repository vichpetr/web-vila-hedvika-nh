import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vila Hedvika",
  description: "Stylové ubytování v Nových Hradech",
  icons: {
    icon: [
      { url: "/favicon.ico?v=2" },
      { url: "/favicon.svg?v=2", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png?v=2",
  },
  manifest: "/site.webmanifest?v=2",
  other: {
    "seznam-wmt": "0cGJIqDtRmWj1SDg4Op2W46x2LenXEnu",
    // Bing Webmaster Tools: the simplest path is "Import from Google Search Console"
    // (no code needed). If you verify by meta tag instead, paste the code here:
    // "msvalidate.01": "<KÓD_Z_BING_WEBMASTER_TOOLS>",
  },
};

export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
