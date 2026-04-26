import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vila Hedvika",
  description: "Luxusní ubytování v Nových Hradech",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html>
      <body class="bg-stone-50 text-stone-900 font-sans">
        {children}
      </body>
    </html>
  );
}
