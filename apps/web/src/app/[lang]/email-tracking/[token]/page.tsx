import type { Metadata } from "next";
import { getTranslations } from "@/i18n/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Opened from the footer of an e-mail. Asks first, because mail scanners open links on their own. */
export default async function EmailTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; token: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { lang, token } = await params;
  const { result } = await searchParams;
  const t = getTranslations(lang as any);

  return (
    <section className="mx-auto max-w-2xl px-5 py-16 sm:px-6 lg:py-24">
      <h1 className="text-3xl font-bold tracking-tight text-stone-900">{t('emailTracking.title')}</h1>
      {result === 'done' ? (
        <p role="status" className="mt-5 text-lg leading-relaxed text-stone-700">{t('emailTracking.done')}</p>
      ) : (
        <>
          <p className="mt-5 text-lg leading-relaxed text-stone-700">{t('emailTracking.text')}</p>
          {result === 'error' && <p role="alert" className="mt-5 text-red-700">{t('emailTracking.error')}</p>}
          <form action="/api/email-tracking" method="POST" className="mt-8">
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="lang" value={lang} />
            <button type="submit" className="btn btn-primary min-h-14 px-8 text-lg">{t('emailTracking.submit')}</button>
          </form>
        </>
      )}
    </section>
  );
}
