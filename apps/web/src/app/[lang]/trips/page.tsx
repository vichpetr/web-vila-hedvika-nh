import {useTranslations} from "@/i18n/utils";
import Link from "next/link";
import {Bike, Landmark, Waves, Telescope, PawPrint, Package, ExternalLink} from "lucide-react";
import type {Metadata} from "next";

export const runtime = "edge";

export async function generateMetadata({
                                           params,
                                       }: {
    params: Promise<{ lang: string }>;
}): Promise<Metadata> {
    const {lang} = await params;
    const t = useTranslations(lang as any);

    return {
        title: `${t('trips.title')} | Vila Hedvika`,
        description: t('trips.description'),
    };
}

export default async function TripsPage({
                                            params,
                                        }: {
    params: Promise<{ lang: string }>;
}) {
    const {lang} = await params;
    const t = useTranslations(lang as any);

    return (
        <div className="py-24 bg-stone-50 min-h-screen">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header Section */}
                <div className="text-center mb-16">
                    <h1 className="text-4xl md:text-6xl font-bold text-stone-900 mb-4 tracking-tight">
                        {t('trips.title')}
                    </h1>
                    <h2 className="text-2xl md:text-3xl text-stone-700 mb-8 font-light italic">
                        {t('trips.subtitle')}
                    </h2>
                    <div className="w-24 h-1.5 bg-stone-800 mx-auto mb-10"></div>
                    <p className="text-lg md:text-xl text-stone-600 max-w-4xl mx-auto leading-relaxed">
                        {t('trips.intro')}
                    </p>
</div>

                 {/* Partner Logos */}
                 <div className="bg-stone-800 text-stone-400 py-10 sm:col-span-2 rounded-[3rem]">
                     <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                         <div className="flex flex-col sm:flex-row items-center justify-center gap-8">
                             <a href="https://www.kudyznudy.cz/" target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-3 text-stone-300 hover:text-white transition-colors">
                                 <img src="/partners/kudy-z-nudy.svg" alt="Kudy z nudy"
                                      className="h-10 object-contain"/>
                             </a>
                             <div>
                                 <a href="https://mastale.cz" target="_blank" rel="noopener noreferrer"
                                    className="flex items-center gap-3 text-black hover:text-indigo-900 transition-colors">
                                     <img src="/partners/mastale.png" alt="Mastale" className="h-10 object-contain"/>
                                     <div className="text-sm font-medium">mastale.cz</div>
                                 </a>
                             </div>
                         </div>
                     </div>
                 </div>

                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 lg:gap-12 items-stretch">
                    {/* Cycling Section */}
                    <div
                        className="bg-white rounded-3xl p-5 sm:p-10 shadow-sm border border-stone-200 flex flex-col w-full">
                        <div className="flex items-center gap-4 mb-8">
                            <div className="bg-stone-100 p-3 rounded-2xl">
                                <Bike className="h-8 w-8 text-stone-800"/>
                            </div>
                            <h3 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.cycling.title')}</h3>
                        </div>

                        <div className="space-y-8 flex-1">
                            <div>
                                <div className="flex items-center justify-between gap-4 mb-2">
                                    <h4 className="text-xl font-bold text-stone-800">{t('trips.cycling.mastale.title')}</h4>
                                    <a href="https://www.kudyznudy.cz/aktivity/toulovcovy-mastale-za-prirodou-na-kole"
                                       target="_blank" rel="noopener noreferrer"
                                       className="text-stone-400 hover:text-stone-800 transition-colors">
                                        <ExternalLink className="h-4 w-4"/>
                                    </a>
                                </div>
                                <p className="text-stone-600 leading-relaxed text-base">
                                    {t('trips.cycling.mastale.text')}
                                </p>
                            </div>

                            <div>
                                <div className="flex items-center justify-between gap-4 mb-2">
                                    <h4 className="text-xl font-bold text-stone-800">{t('trips.cycling.pivnicka.title')}</h4>
                                    <a href="https://www.kudyznudy.cz/aktivity/pivnicka-rokle-unikatni-cesky-kanon"
                                       target="_blank" rel="noopener noreferrer"
                                       className="text-stone-400 hover:text-stone-800 transition-colors">
                                        <ExternalLink className="h-4 w-4"/>
                                    </a>
                                </div>
                                <p className="text-stone-600 leading-relaxed text-base">
                                    {t('trips.cycling.pivnicka.text')}
                                </p>
                            </div>

                            <div>
                                <div className="flex items-center justify-between gap-4 mb-2">
                                    <h4 className="text-xl font-bold text-stone-800">{t('trips.cycling.kupadla.title')}</h4>
                                    <div className="flex gap-2">
                                        <a href="https://www.turistika.cz/mista/kupadla/detail" target="_blank"
                                           rel="noopener noreferrer"
                                           className="text-stone-400 hover:text-stone-800 transition-colors">
                                            <ExternalLink className="h-4 w-4"/>
                                        </a>
                                        <a href="https://blog.veruce.cz/kolumbovo-vejce-a-kupadla-z-boru-u-skutce/"
                                           target="_blank" rel="noopener noreferrer"
                                           className="text-stone-400 hover:text-stone-800 transition-colors">
                                            <ExternalLink className="h-4 w-4"/>
                                        </a>
                                    </div>
                                </div>
                                <p className="text-stone-600 leading-relaxed text-base">
                                    {t('trips.cycling.kupadla.text')}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-6">
                                <div>
                                    <div className="flex items-center justify-between gap-4 mb-2">
                                        <h4 className="text-xl font-bold text-stone-800">{t('trips.cycling.kolumbus.title')}</h4>
                                        <a href="https://www.kudyznudy.cz/aktivity/kolumbovo-vejce-nedaleko-boru-u-skutce"
                                           target="_blank" rel="noopener noreferrer"
                                           className="text-stone-400 hover:text-stone-800 transition-colors">
                                            <ExternalLink className="h-4 w-4"/>
                                        </a>
                                    </div>
                                    <p className="text-stone-600 leading-relaxed text-base">
                                        {t('trips.cycling.kolumbus.text')}
                                    </p>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between gap-4 mb-2">
                                        <h4 className="text-xl font-bold text-stone-800">{t('trips.cycling.stul.title')}</h4>
                                        <a href="http://www.toulovcovymastale.cz/pansky-stul-unikatne-upraveny-piskovcovy-balvan/"
                                           target="_blank" rel="noopener noreferrer"
                                           className="text-stone-400 hover:text-stone-800 transition-colors">
                                            <ExternalLink className="h-4 w-4"/>
                                        </a>
                                    </div>
                                    <p className="text-stone-600 leading-relaxed text-base">
                                        {t('trips.cycling.stul.text')}
                                    </p>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between gap-4 mb-2">
                                        <h4 className="text-xl font-bold text-stone-800">{t('trips.cycling.silink.title')}</h4>
                                        <a href="https://www.kudyznudy.cz/aktivity/silinkuv-dul-via-ferrata"
                                           target="_blank" rel="noopener noreferrer"
                                           className="text-stone-400 hover:text-stone-800 transition-colors">
                                            <ExternalLink className="h-4 w-4"/>
                                        </a>
                                    </div>
                                    <p className="text-stone-600 leading-relaxed text-base">
                                        {t('trips.cycling.silink.text')}
                                    </p>
                                </div>
                            </div>

                            <div
                                className="bg-stone-50 p-6 rounded-2xl border border-stone-100 italic text-stone-500 text-sm">
                                <div className="flex items-start gap-3">
                                    <ExternalLink className="h-4 w-4 shrink-0 mt-0.5"/>
                                    <p>
                                        {t('trips.cycling.moreInfoPrefix')}
                                        <a href="https://www.mastale.cz" target="_blank" rel="noopener noreferrer"
                                           className="text-stone-800 font-bold hover:underline">www.mastale.cz</a>
                                        {t('trips.cycling.moreInfoSuffix')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* History Section */}
                    <div
                        className="bg-white rounded-3xl p-5 sm:p-10 shadow-sm border border-stone-200 flex flex-col w-full">
                        <div className="flex items-center gap-4 mb-10">
                            <div className="bg-stone-100 p-3 rounded-2xl">
                                <Landmark className="h-8 w-8 text-stone-800"/>
                            </div>
                            <h3 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.history.title')}</h3>
                        </div>

                        <div className="grid grid-cols-1 gap-8 flex-1 text-base">
                            {[
                                {key: 'nh', url: 'https://www.nove-hrady.cz/'},
                                {key: 'litomysl', url: 'https://www.unesco-czech.cz/litomysl/predstaveni/'},
                                {key: 'policka', url: 'https://www.policka.org/'},
                                {key: 'kosumberk', url: 'https://www.hradkosumberk.cz/'},
                                {key: 'rychmburk', url: 'https://rychmburk.cz/'},
                                {key: 'chrudim', url: 'https://www.chrudim.eu/'},
                                {
                                    key: 'kunetice',
                                    url: 'https://www.kudyznudy.cz/aktivity/kuneticka-hora-se-probouzi-vitejte-na-kunce'
                                }
                            ].map(item => (
                                <div key={item.key} className="border-l-4 border-stone-100 pl-6 py-1">
                                    <div className="flex items-center justify-between gap-4 mb-2">
                                        <h4 className="text-lg font-bold text-stone-800">{t(`trips.history.${item.key}.title` as any)}</h4>
                                        {item.url && (
                                            <a href={item.url} target="_blank" rel="noopener noreferrer"
                                               className="text-stone-400 hover:text-stone-800 transition-colors">
                                                <ExternalLink className="h-4 w-4"/>
                                            </a>
                                        )}
                                    </div>
                                    <p className="text-stone-600 leading-relaxed line-clamp-3">{t(`trips.history.${item.key}.text` as any)}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Swimming Section */}
                    <div
                        className="bg-white rounded-3xl p-5 sm:p-10 shadow-sm border border-stone-200 flex flex-col w-full">
                        <div className="flex items-center gap-4 mb-8">
                            <div className="bg-stone-100 p-3 rounded-2xl">
                                <Waves className="h-8 w-8 text-stone-800"/>
                            </div>
                            <h3 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.swimming.title')}</h3>
                        </div>

                        <p className="text-stone-500 mb-8 font-medium text-base">{t('trips.swimming.subtitle')}</p>

                        <div className="grid grid-cols-1 gap-8 flex-1 text-base">
                            {['roudna', 'myto', 'litomysl'].map(key => (
                                <div key={key}>
                                    <h4 className="text-lg font-bold text-stone-800 mb-2">{t(`trips.swimming.${key}.title` as any)}</h4>
                                    <p className="text-stone-600 leading-relaxed">{t(`trips.swimming.${key}.text` as any)}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Lookout Towers */}
                    <div
                        className="bg-white rounded-3xl p-5 sm:p-10 shadow-sm border border-stone-200 flex flex-col w-full">
                        <div className="flex items-center gap-4 mb-8">
                            <div className="bg-stone-100 p-3 rounded-2xl">
                                <Telescope className="h-8 w-8 text-stone-800"/>
                            </div>
                            <h3 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.lookout.title')}</h3>
                        </div>

                        <p className="text-stone-500 mb-8 font-medium text-base">{t('trips.lookout.subtitle')}</p>

                        <div className="grid grid-cols-1 gap-4 flex-1">
                            {[
                                {key: 'toulovec', url: 'https://www.kudyznudy.cz/aktivity/toulovcova-rozhledna'},
                                {
                                    key: 'boruvka',
                                    url: 'https://www.kudyznudy.cz/aktivity/rozhledna-boruvka-u-hluboe-na-pardubicku'
                                },
                                {key: 'terezka', url: 'https://www.mastale.cz/cs/terezka'}
                            ].map(item => (
                                <div key={item.key}
                                     className="bg-stone-50 p-6 rounded-2xl border border-stone-100 hover:border-stone-300 transition-colors">
                                    <div className="flex items-center justify-between gap-4 mb-3">
                                        <h4 className="text-base font-bold text-stone-800">{t(`trips.lookout.${item.key}.title` as any)}</h4>
                                        <a href={item.url} target="_blank" rel="noopener noreferrer"
                                           className="text-stone-400 hover:text-stone-800 transition-colors">
                                            <ExternalLink className="h-4 w-4"/>
                                        </a>
                                    </div>
                                    <p className="text-sm text-stone-600 line-clamp-3">{t(`trips.lookout.${item.key}.text` as any)}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Pasicka Section */}
                    <div
                        className="bg-white rounded-3xl p-5 sm:p-10 shadow-sm border border-stone-200 flex flex-col w-full sm:col-span-2">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-8">
                            <div className="bg-stone-100 p-3 rounded-2xl w-fit">
                                <PawPrint className="h-8 w-8 text-stone-800"/>
                            </div>
                            <h3 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.pasicka.title')}</h3>
                        </div>
                        <p className="text-stone-600 leading-relaxed flex-1 text-sm md:text-base">{t('trips.pasicka.text')}</p>
                    </div>

                    {/* Other Tips */}
                    <div
                        className="bg-white rounded-3xl p-5 sm:p-10 shadow-sm border border-stone-200 flex flex-col w-full sm:col-span-2">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-10">
                            <div className="bg-stone-100 p-3 rounded-2xl w-fit">
                                <Package className="h-8 w-8 text-stone-800"/>
                            </div>
                            <h3 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.other.title')}</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-base flex-1">
                            {['kopec', 'slatiny', 'peklo'].map(key => (
                                <div key={key}>
                                    <h4 className="text-xl font-bold text-stone-800 mb-4">{t(`trips.other.${key}.title` as any)}</h4>
                                    <p className="text-stone-600 leading-relaxed">{t(`trips.other.${key}.text` as any)}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer Call to Action - spans full width */}
                    <section
                        className="bg-stone-900 text-white p-10 md:p-16 rounded-[3rem] text-center shadow-2xl overflow-hidden relative group sm:col-span-2 mt-8">
                        <div
                            className="absolute inset-0 bg-stone-800/50 group-hover:scale-105 transition-transform duration-700 pointer-events-none"></div>
                        <div className="relative z-10">
                            <h3 className="text-3xl md:text-4xl font-bold mb-6 italic">{t('rules.questionTitle')}</h3>
                            <p className="text-stone-400 mb-10 text-lg md:text-xl max-w-2xl mx-auto">
                                {t('rules.questionText')}
                            </p>
                            <Link href={`/${lang}#booking`}
                                  className="inline-block bg-white text-stone-900 px-12 py-4 rounded-full font-bold hover:bg-stone-100 transition-all shadow-xl hover:scale-105 active:scale-95">
                                {t('rules.goToBooking')}
                            </Link>
                        </div>
</section>
                 </div>
            </div>
        </div>
    );
}
