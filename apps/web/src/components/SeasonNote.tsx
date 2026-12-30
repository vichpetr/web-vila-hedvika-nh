import React from 'react';
import { getTranslations } from '@/i18n/utils';

interface Props {
  lang: string;
  /** First and last bookable day as "MM-DD". */
  season: { start: string; end: string };
  phone: string;
}

export default function SeasonNote({ lang, season, phone }: Props) {
  const t = getTranslations(lang as any);
  const [startMonth, endMonth] = [season.start, season.end].map(day => Number(day.slice(0, 2)));
  const date = (day: string) =>
    new Date(`2024-${day}T00:00:00Z`).toLocaleDateString(t('common.locale'), { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/ /g, '\u00a0');
  const [before, after] = t('hero.season.phone').split('{phone}');

  return (
    <div>
      <p className="text-lg font-bold">
        {t('hero.season.dates').replace('{start}', date(season.start)).replace('{end}', date(season.end))}
      </p>
      {/* The sentence above already gives the dates, so the year strip is only for the eye. */}
      <ol aria-hidden="true" className="mt-3 grid grid-cols-12 gap-[3px] text-center text-xs sm:text-sm">
        {t('hero.season.months').split(',').map((month, i) => {
          const open = i + 1 >= startMonth && i + 1 <= endMonth;
          return (
            <li key={month} className={`rounded-[3px] py-1.5 leading-none ${open ? 'bg-surface-btn font-semibold text-on-surface-btn' : 'bg-surface-deep text-surface-text'}`}>
              {month}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 leading-relaxed text-surface-text">
        {before}
        <a href={`tel:${phone.replace(/\s/g, '')}`} className="whitespace-nowrap font-semibold text-on-surface underline underline-offset-4">{phone}</a>
        {after}
      </p>
    </div>
  );
}
