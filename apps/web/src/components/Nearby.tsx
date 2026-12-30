import Link from "next/link";
import PlaceDrawing from "./PlaceDrawing";
import { getTranslations } from "@/i18n/utils";
import { TRIPS } from "@/lib/trips";

/** The house and the trips from it as stops on one road: across on wide screens, a list on phones. */
export default function Nearby({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const stops = [{ id: 'house', drawing: 'house', path: null } as const, ...TRIPS];

  return (
    <ol className="mt-10 grid gap-9 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
      {stops.map(({ id, drawing, path }, i) => (
        <li key={id} className="grid grid-cols-[7rem_1fr] items-start gap-x-6 sm:block">
          <div className="sm:flex sm:h-[9.5rem] sm:items-end">
            <PlaceDrawing name={drawing} className={`w-full text-surface-btn ${id === 'house' ? 'sm:max-w-[13.5rem]' : 'sm:max-w-[17rem]'}`} />
          </div>
          <div className={`relative mb-5 hidden h-4 border-t-[3px] border-surface-btn sm:block ${i < stops.length - 1 ? "lg:-mr-9" : ""}`} aria-hidden="true">
            <span className={`absolute -top-2.5 left-0 size-[17px] rounded-full border-[3px] border-surface-btn ${i === 0 ? 'bg-surface-btn' : 'bg-surface'}`} />
          </div>
          <div>
            <p className="font-bold text-surface-btn">{t(`location.${id}.distance`)}</p>
            <h3 className="mt-1 text-xl font-bold lg:text-2xl">
              {path ? (
                <Link href={`/${lang}${path}`} className="underline underline-offset-4 hover:decoration-2">{t(`location.${id}.title`)}</Link>
              ) : t(`location.${id}.title`)}
            </h3>
            <p className="mt-1.5 leading-relaxed text-surface-text">{t(`location.${id}.text`)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
