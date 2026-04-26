import Hero from "@/components/Hero";
import Gallery from "@/components/Gallery";
import BookingSection from "@/components/BookingSection";

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;

  return (
    <>
      <div id="home">
        <Hero lang={lang} />
      </div>

      <section id="about" className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-stone-900 mb-8 tracking-tight">O vile Hedvika</h2>
          <div className="prose prose-stone prose-lg mx-auto text-stone-600 leading-relaxed space-y-6">
            <p>
              Vila Hedvika je citlivě zrekonstruovaný dům z počátku 20. století, který se nachází v srdci malebného městečka Nové Hrady. 
              Nabízíme vám unikátní spojení historického kouzla s moderním komfortem.
            </p>
            <p>
              Dům je ideálním místem pro rodinnou dovolenou, setkání s přáteli nebo klidný únik z velkoměsta. 
              K dispozici máte prostornou zahradu, plně vybavenou kuchyni a několik útulných ložnic.
            </p>
          </div>
        </div>
      </section>

      <div id="gallery">
        <Gallery lang={lang} />
      </div>

      <BookingSection lang={lang} />
    </>
  );
}
