import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vila Hedvika",
  description: "Luxusní ubytování v Nových Hradech",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  other: {
    "seznam-wmt": "9SD1jb4jaHP1TPNSPpa2tg1L9nt4GGpu",
  },
};

export const runtime = "edge";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html>
      <body className="bg-stone-50 text-stone-900 font-sans">
        {children}
      </body>
    </html>
  );
}
