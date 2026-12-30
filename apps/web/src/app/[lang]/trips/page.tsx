import {getTranslations} from "@/i18n/utils";
import Link from "next/link";
import {Bike, ExternalLink, Landmark, PawPrint, Telescope, Waves, type LucideIcon} from "lucide-react";
import type {ReactNode} from "react";
import {notFound} from "next/navigation";
import Nearby from "@/components/Nearby";
import type {Metadata} from "next";
import {buildAlternates, buildOpenGraph, isLang} from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({
                                           params,
                                       }: {
    params: Promise<{ lang: string }>;
}): Promise<Metadata> {
    const {lang} = await params;
    if (!isLang(lang)) return {};
    const t = getTranslations(lang);

    // Bare title only — the root layout's title.template appends the brand.
    return {
        title: t('trips.metaTitle'),
        description: t('trips.description'),
        alternates: buildAlternates(lang, '/trips'),
        openGraph: buildOpenGraph({
            lang,
            path: '/trips',
            title: t('trips.metaTitle'),
            description: t('trips.description'),
            locale: t('common.locale'),
            siteName: t('hero.title'),
        }),
    };
}

type Tip = {key: string; urls?: string[]};

const CYCLING: Tip[] = [
    {key: 'cycling.pivnicka', urls: ['https://www.kudyznudy.cz/aktivity/pivnicka-rokle-unikatni-cesky-kanon']},
    {key: 'cycling.kupadla', urls: ['https://www.turistika.cz/mista/kupadla/detail', 'https://blog.veruce.cz/kolumbovo-vejce-a-kupadla-z-boru-u-skutce/']},
    {key: 'cycling.kolumbus', urls: ['https://www.kudyznudy.cz/aktivity/kolumbovo-vejce-nedaleko-boru-u-skutce']},
    {key: 'cycling.stul', urls: ['http://www.toulovcovymastale.cz/pansky-stul-unikatne-upraveny-piskovcovy-balvan/']},
    {key: 'cycling.silink', urls: ['https://www.kudyznudy.cz/aktivity/silinkuv-dul-via-ferrata']},
];
const HISTORY: Tip[] = [
    {key: 'history.policka', urls: ['https://www.policka.org/']},
    {key: 'history.kosumberk', urls: ['https://www.hradkosumberk.cz/']},
    {key: 'history.rychmburk', urls: ['https://rychmburk.cz/']},
    {key: 'history.chrudim', urls: ['https://www.chrudim.eu/']},
    {key: 'history.kunetice', urls: ['https://www.kudyznudy.cz/aktivity/kuneticka-hora-se-probouzi-vitejte-na-kunce']},
];
const SWIMMING: Tip[] = [{key: 'swimming.roudna'}, {key: 'swimming.myto'}, {key: 'swimming.litomysl'}];
const LOOKOUTS: Tip[] = [
    {key: 'lookout.toulovec', urls: ['https://www.kudyznudy.cz/aktivity/toulovcova-rozhledna']},
    {key: 'lookout.boruvka', urls: ['https://www.kudyznudy.cz/aktivity/rozhledna-boruvka-u-hluboe-na-pardubicku']},
    {key: 'lookout.terezka', urls: ['https://www.mastale.cz/cs/terezka']},
];
const OTHER: Tip[] = [{key: 'other.kopec'}, {key: 'other.slatiny'}, {key: 'other.peklo'}];

const CONTAINER = 'mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8';

function GroupTitle({icon: Icon, children}: {icon: LucideIcon; children: ReactNode}) {
    return (
        <h2 className="flex items-center gap-4 text-2xl font-bold leading-tight tracking-tight text-stone-900 lg:text-3xl">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-surface text-surface-btn">
                <Icon aria-hidden="true" className="size-6"/>
            </span>
            {children}
        </h2>
    );
}

function Tips({lang, tips, className = ''}: {lang: string; tips: Tip[]; className?: string}) {
    const t = getTranslations(lang as any);
    return (
        <ul className={`grid gap-x-10 gap-y-8 ${className}`}>
            {tips.map(({key, urls}) => (
                <li key={key} className="border-l-2 border-brand pl-5">
                    <h3 className="text-lg font-bold text-stone-900">{t(`trips.${key}.title` as any)}</h3>
                    <p className="mt-1.5 leading-relaxed text-stone-700">{t(`trips.${key}.text` as any)}</p>
                    {urls && (
                        <p className="mt-1 flex flex-wrap gap-x-5">
                            {urls.map((url) => (
                                <a key={url} href={url} target="_blank" rel="noopener noreferrer"
                                   className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand underline underline-offset-4 hover:decoration-2">
                                    {new URL(url).hostname.replace('www.', '')}
                                    <ExternalLink aria-hidden="true" className="size-4"/>
                                </a>
                            ))}
                        </p>
                    )}
                </li>
            ))}
        </ul>
    );
}

export default async function TripsPage({
                                            params,
                                        }: {
    params: Promise<{ lang: string }>;
}) {
    const {lang} = await params;
    if (!isLang(lang)) notFound();
    const t = getTranslations(lang);

    return (
        <>
            <section className="on-surface bg-surface py-12 text-on-surface lg:py-16">
                <div className={CONTAINER}>
                    <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
                        <h1 className="text-4xl font-bold leading-[1.1] tracking-tight lg:text-5xl">{t('trips.title')}</h1>
                        <p className="max-w-[62ch] text-lg leading-relaxed text-surface-text">{t('trips.intro')}</p>
                    </div>
                    <h2 className="sr-only">{t('trips.subtitle')}</h2>
                    <Nearby lang={lang}/>
                </div>
            </section>

            <section className="bg-white py-14 lg:py-20">
                <div className={CONTAINER}>
                    <GroupTitle icon={Bike}>{t('trips.cycling.title')}</GroupTitle>
                    <Tips lang={lang} tips={CYCLING} className="mt-8 md:grid-cols-2 lg:grid-cols-3"/>
                </div>
            </section>

            <section className="bg-tint py-14 lg:py-20">
                <div className={CONTAINER}>
                    <GroupTitle icon={Landmark}>{t('trips.history.title')}</GroupTitle>
                    <Tips lang={lang} tips={HISTORY} className="mt-8 md:grid-cols-2 lg:grid-cols-3"/>
                </div>
            </section>

            <section className="bg-white py-14 lg:py-20">
                <div className={`${CONTAINER} grid gap-14 lg:grid-cols-2 lg:gap-16`}>
                    <div>
                        <GroupTitle icon={Waves}>{t('trips.swimming.title')}</GroupTitle>
                        <p className="mb-8 mt-5 leading-relaxed text-stone-700">{t('trips.swimming.subtitle')}</p>
                        <Tips lang={lang} tips={SWIMMING}/>
                    </div>
                    <div>
                        <GroupTitle icon={Telescope}>{t('trips.lookout.title')}</GroupTitle>
                        <p className="mb-8 mt-5 leading-relaxed text-stone-700">{t('trips.lookout.subtitle')}</p>
                        <Tips lang={lang} tips={LOOKOUTS}/>
                    </div>
                </div>
            </section>

            <section className="bg-tint py-14 lg:py-20">
                <div className={CONTAINER}>
                    <h2 className="text-2xl font-bold leading-tight tracking-tight text-stone-900 lg:text-3xl">{t('trips.other.title')}</h2>
                    <Tips lang={lang} tips={OTHER} className="mt-8 md:grid-cols-3"/>
                    <div className="on-surface mt-12 grid gap-4 rounded-md bg-surface p-6 text-on-surface sm:p-8 lg:grid-cols-[1fr_2fr] lg:gap-10">
                        <h2 className="flex items-start gap-4 text-2xl font-bold leading-tight tracking-tight">
                            <PawPrint aria-hidden="true" className="size-8 shrink-0 text-surface-btn"/>
                            {t('trips.pasicka.title')}
                        </h2>
                        <p className="leading-relaxed text-surface-text">{t('trips.pasicka.text')}</p>
                    </div>
                </div>
            </section>

            <section className="bg-white py-12">
                <div className={`${CONTAINER} flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between`}>
                    <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
                        <a href="https://www.kudyznudy.cz/" target="_blank" rel="noopener noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/partners/kudy-z-nudy.svg" alt="Kudy z nudy" className="h-10 object-contain"/>
                        </a>
                        <a href="https://www.mastale.cz" target="_blank" rel="noopener noreferrer"
                           className="flex items-center gap-3 font-medium text-stone-900 underline-offset-4 hover:underline">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/partners/mastale.png" alt="" className="h-10 object-contain"/>
                            Mikroregion Maštale
                        </a>
                        <p className="max-w-[42ch] text-stone-700">{t('trips.moreInfo')}</p>
                    </div>
                    <Link href={`/${lang}#booking`} className="btn btn-primary min-h-14 shrink-0 px-8 text-lg">{t('nav.selectDates')}</Link>
                </div>
            </section>
        </>
    );
}
