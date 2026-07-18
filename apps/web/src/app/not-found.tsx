import Link from "next/link";
import type { Metadata } from "next";
import { defaultLang } from "@/i18n/ui";

export const metadata: Metadata = {
  title: "Stránka nenalezena | Vila Hedvika",
  robots: { index: false, follow: true },
};

// Renders its own <html>/<body>: the root layout returns children as-is, and this page
// is outside the [lang] layout that normally supplies them.
export default function NotFound() {
  return (
    <html lang={defaultLang}>
      <body className="bg-stone-50 text-stone-900 font-sans min-h-screen flex items-center justify-center">
        <main className="text-center px-4">
          <p className="text-6xl font-bold text-stone-300 mb-4">404</p>
          <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
            Tuto stránku jsme nenašli
          </h1>
          <p className="text-stone-600 mb-8">
            Odkaz je nejspíš zastaralý nebo obsahuje překlep.
          </p>
          <Link
            href={`/${defaultLang}`}
            className="inline-block bg-stone-900 text-white px-6 py-3 rounded-xl hover:bg-stone-700 transition-colors"
          >
            Zpět na úvodní stránku
          </Link>
        </main>
      </body>
    </html>
  );
}
