import type { Metadata } from "next";
import "./globals.css";
import { validateRequest } from "@/lib/auth-next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Vila Hedvika",
  description: "Luxusní ubytování v Nových Hradech",
};

export const runtime = "edge";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user } = await validateRequest();
  
  return (
    <html lang="cs">
      <body className="bg-stone-50 text-stone-900 font-sans">
        <Navbar lang="cs" user={user} />
        <main>
          {children}
        </main>
        <Footer lang="cs" />
      </body>
    </html>
  );
}
