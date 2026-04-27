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
