import React from 'react';
import { getTranslations } from '@/i18n/utils';

interface Props {
  lang: string;
  reservations: any[];
  season: { start: string; end: string };
  today: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Every night of the season on one screen: paid, waiting for payment, and weekends still to sell. */
export default function SeasonGrid({ lang, reservations, season, today }: Props) {
  const t = getTranslations(lang as any);
  const months = t('calendar.months').split(',');
  // Once this year's season is over, the next one is what the owner sells.
  const year = Number(today.slice(0, 4)) + (today.slice(5) > season.end ? 1 : 0);

  const statusOf = (night: string) =>
    reservations.find(r => r.status !== 'cancelled' && night >= r.date_from.slice(0, 10) && night < r.date_to.slice(0, 10));

  const firstMonth = Number(season.start.slice(0, 2));
  const lastMonth = Number(season.end.slice(0, 2));
  let total = 0;
  let booked = 0;
  const rows = Array.from({ length: Math.max(0, lastMonth - firstMonth + 1) }, (_, i) => {
    const month = firstMonth + i;
    const days = new Date(year, month, 0).getDate();
    const nights = Array.from({ length: days }, (_, d) => {
      const monthDay = `${pad(month)}-${pad(d + 1)}`;
      if (monthDay < season.start || monthDay > season.end) return { day: d + 1, kind: 'closed' as const, label: '' };
      const reservation = statusOf(`${year}-${monthDay}`);
      total += 1;
      if (reservation) {
        booked += 1;
        return { day: d + 1, kind: reservation.status === 'paid' ? 'paid' as const : 'due' as const, label: `${reservation.first_name} ${reservation.last_name}` };
      }
      const weekday = new Date(year, month - 1, d + 1).getDay();
      return { day: d + 1, kind: weekday === 5 || weekday === 6 ? 'weekend' as const : 'free' as const, label: '' };
    });
    return { month, nights };
  });

  const style = {
    paid: 'bg-paid text-white font-bold',
    due: 'bg-due-soft text-due font-bold ring-1 ring-inset ring-due-line',
    weekend: 'bg-[#dce8f1] text-stone-900',
    free: 'bg-white text-stone-500 ring-1 ring-inset ring-stone-200',
    closed: 'text-stone-300',
  };

  return (
    <section className="panel hidden p-6 md:block">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 className="text-lg font-bold text-stone-900">
          {t('admin.overview.season').replace('{year}', String(year)).replace('{booked}', String(booked)).replace('{total}', String(total))}
        </h2>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-stone-600">
          {([['paid', t('status.paid')], ['due', t('admin.filter.unpaid')], ['weekend', t('admin.overview.weekendFree')]] as const).map(([kind, label]) => (
            <li key={kind} className="flex items-center gap-2"><span aria-hidden="true" className={`h-4 w-4 rounded-sm ${style[kind]}`} />{label}</li>
          ))}
        </ul>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[720px] space-y-[3px]">
          {rows.map(({ month, nights }) => (
            <div key={month} className="grid grid-cols-[88px_repeat(31,minmax(0,1fr))] items-center gap-[3px]">
              <span className="text-[15px] text-stone-900">{months[month - 1]}</span>
              {nights.map(({ day, kind, label }) => (
                <span key={day} title={label || undefined} className={`flex h-7 items-center justify-center rounded-sm text-[13px] tabular-nums ${style[kind]}`}>
                  {day}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
