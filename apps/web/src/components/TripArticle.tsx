import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlaceDrawing from "./PlaceDrawing";
import { getTranslations } from "@/i18n/utils";
import { buildAlternates, buildOpenGraph, isLang } from "@/lib/site";
import { TRIPS, tripById, type TripId } from "@/lib/trips";

export function tripMetadata(lang: string, id: TripId): Metadata {
  if (!isLang(lang)) return {};
  const t = getTranslations(lang);
  const { path, texts } = tripById(id);
  const title = t(`${texts}.title`);
  const description = t(`${texts}.description`);

  return {
    title,
    description,
    alternates: buildAlternates(lang, path),
    openGraph: buildOpenGraph({ lang, path, title, description, locale: t('common.locale'), siteName: t('hero.title') }),
  };
}

export default function TripArticle({ lang, id }: { lang: string; id: TripId }) {
  if (!isLang(lang)) notFound();
  const t = getTranslations(lang);
  const { texts, drawing, sources } = tripById(id);

  return (
    <article className="bg-stone-50 py-16 md:py-24">
      <div className="mx-auto max-w-4xl space-y-14 px-4 sm:px-6 lg:px-8">
        <header className="grid items-end gap-8 md:grid-cols-[1.7fr_1fr] md:gap-12">
          <h1 className="text-4xl font-bold tracking-tight text-stone-900 md:text-5xl">{t(`${texts}.title`)}</h1>
          <PlaceDrawing name={drawing} className="w-56 text-brand md:w-full" />
          <p className="text-lg leading-relaxed text-stone-600 md:col-span-2 md:text-xl">{t(`${texts}.intro`)}</p>
        </header>

        <section>
          <h2 className="mb-4 text-2xl font-bold text-stone-900 md:text-3xl">{t(`${texts}.listTitle`)}</h2>
          <p className="mb-6 leading-relaxed text-stone-600">{t(`${texts}.listIntro`)}</p>
          <ul className="space-y-4">
            {([1, 2, 3] as const).map((n) => (
              <li key={n} className="panel p-6">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-xl font-bold text-stone-800">{t(`${texts}.item${n}.title`)}</h3>
                  <span className="font-semibold text-stone-800">{t(`${texts}.item${n}.note`)}</span>
                </div>
                <p className="leading-relaxed text-stone-600">{t(`${texts}.item${n}.text`)}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          {(['see', 'tips'] as const).map((part) => (
            <section key={part}>
              <h2 className="mb-4 text-2xl font-bold text-stone-900">{t(`${texts}.${part}Title`)}</h2>
              <ul className="list-disc space-y-2 pl-5 leading-relaxed text-stone-600">
                {t(`${texts}.${part}Items`).split('\n').map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
          ))}
        </div>

        <section className="on-surface rounded-xl bg-surface p-6 text-on-surface sm:p-10">
          <h2 className="mb-4 text-2xl font-bold md:text-3xl">{t(`${texts}.stayTitle`)}</h2>
          <p className="mb-6 leading-relaxed text-surface-text">{t(`${texts}.stayText`)}</p>
          <Link href={`/${lang}#booking`} className="btn btn-surface">{t('trip.stayCta')}</Link>
        </section>

        <nav aria-labelledby="more-trips">
          <h2 id="more-trips" className="mb-6 text-2xl font-bold text-stone-900">{t('trip.more')}</h2>
          <ul className="grid gap-8 sm:grid-cols-2">
            {TRIPS.filter((trip) => trip.id !== id).map((trip) => (
              <li key={trip.id}>
                <Link href={`/${lang}${trip.path}`} className="flex items-end gap-5 text-lg font-bold text-stone-900 underline underline-offset-4 hover:decoration-2">
                  <PlaceDrawing name={trip.drawing} className="w-28 shrink-0 text-brand" />
                  {t(`location.${trip.id}.title`)}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`/${lang}/trips`} className="mt-8 inline-flex min-h-11 items-center font-semibold text-stone-800 underline underline-offset-4">
            {t('trip.all')}
          </Link>
        </nav>

        <footer className="text-sm text-stone-600">
          {t('trip.sources')}{' '}
          {sources.map(({ label, url }, i) => (
            <span key={url}>
              {i > 0 && ', '}
              <a href={url} target="_blank" rel="noopener noreferrer" className="underline hover:text-stone-900">{label}</a>
            </span>
          ))}
        </footer>
      </div>
    </article>
  );
}
