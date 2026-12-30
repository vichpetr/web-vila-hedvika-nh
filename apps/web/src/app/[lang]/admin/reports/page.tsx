import { validateRequest } from "@/lib/auth-next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminHeading from "../AdminHeading";
import { getTranslations } from "@/i18n/utils";

export const dynamic = "force-dynamic";

export default async function ReportsPage({ 
  params, 
  searchParams 
}: { 
  params: Promise<{ lang: string }>, 
  searchParams: Promise<{ year?: string }> 
}) {
  const { lang } = await params;
  const { year } = await searchParams;
  const t = getTranslations(lang as any);
	const { user } = await validateRequest();

	if (!user || user.role !== "admin") {
		return redirect(`/api/auth/login/google`);
	}

  const currentYear = new Date().getFullYear();
  const selectedYear = /^\d{4}$/.test(year ?? '') ? year! : String(currentYear);
  const db = getDB();

  const { results: reservations } = db ? await db.prepare(
    "SELECT * FROM reservations WHERE status IN ('paid', 'reserved') AND strftime('%Y', date_from) = ? ORDER BY date_from ASC"
  ).bind(selectedYear).all() : { results: [] };
  const { results: usedYears } = db ? await db.prepare(
    "SELECT DISTINCT strftime('%Y', date_from) AS year FROM reservations WHERE status IN ('paid', 'reserved')"
  ).all() : { results: [] };
  const years = [...new Set([...usedYears.map((r: any) => String(r.year)), String(currentYear), selectedYear])].sort();
  const { results: seasonRows } = db ? await db.prepare(
    "SELECT key, value FROM settings WHERE key IN ('season_start', 'season_end')"
  ).all() : { results: [] };
  const season = Object.fromEntries(seasonRows.map((r: any) => [r.key, r.value]));
  const seasonFrom = Number((season.season_start || '04-01').slice(0, 2));
  const seasonTo = Number((season.season_end || '09-30').slice(0, 2));

  // Basic stats
  const totalRevenue = reservations.reduce((acc: number, res: any) => acc + (res.price || 0), 0);
  const totalNights = reservations.reduce((acc: number, res: any) => {
    const from = new Date(res.date_from);
    const to = new Date(res.date_to);
    return acc + Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
  }, 0);

  // Monthly breakdown
  const monthlyStats = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const monthReservations = reservations.filter((res: any) => {
      const d = new Date(res.date_from);
      return (d.getMonth() + 1) === month;
    });
    
    return {
      month,
      revenue: monthReservations.reduce((acc: number, res: any) => acc + (res.price || 0), 0),
      nights: monthReservations.reduce((acc: number, res: any) => {
        const from = new Date(res.date_from);
        const to = new Date(res.date_to);
        return acc + Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
      }, 0),
      count: monthReservations.length
    };
  }).filter(m => m.count > 0 || (m.month >= seasonFrom && m.month <= seasonTo)); // Show only season or active months

  const maxRevenue = Math.max(...monthlyStats.map(m => m.revenue), 1);
  const maxNights = Math.max(...monthlyStats.map(m => m.nights), 1);

  const locale = t('common.locale');
  const money = (n: number) => `${n.toLocaleString(locale)} ${t('common.currency')}`;
  const monthName = (month: number) =>
    new Date(2000, month - 1).toLocaleString(locale, { month: 'long' });
  const charts = [
    { id: 'revenue', title: t('admin.reports.revenue'), max: maxRevenue, value: (m: typeof monthlyStats[number]) => m.revenue, label: money },
    { id: 'nights', title: t('admin.reports.nights'), max: maxNights, value: (m: typeof monthlyStats[number]) => m.nights, label: String },
  ];

  return (
    <>
      <AdminHeading title={t('admin.tabs.reports')}>
        <nav aria-label={t('admin.reports.selectYear')} className="flex flex-wrap gap-2">
          {years.map(y => (
            <Link key={y} href={`/${lang}/admin/reports?year=${y}`} aria-current={selectedYear === y ? 'page' : undefined} className={`btn px-4 ${selectedYear === y ? 'btn-primary' : 'btn-outline'}`}>
              {y}
            </Link>
          ))}
        </nav>
      </AdminHeading>

      <dl className="panel mb-5 grid gap-px overflow-hidden bg-stone-200 sm:grid-cols-3">
        {[
          [t('admin.reports.revenue'), money(totalRevenue)],
          [t('admin.reports.totalNights'), String(totalNights)],
          [t('admin.reports.bookingsCount'), String(reservations.length)],
        ].map(([label, value]) => (
          <div key={label} className="bg-white p-5">
            <dt className="text-stone-500">{label}</dt>
            <dd className="mt-1 text-2xl font-bold tracking-tight text-stone-900">{value}</dd>
          </div>
        ))}
      </dl>

      {reservations.length === 0 ? (
        <p className="panel p-10 text-center text-stone-500">{t('admin.reports.empty').replace('{year}', selectedYear)}</p>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-2">
            {charts.map(chart => (
              <section key={chart.id} className="panel p-5 sm:p-6">
                <h2 className="mb-5 text-lg font-bold text-stone-900">{chart.title} {selectedYear}</h2>
                <ul className="space-y-2">
                  {monthlyStats.map(stat => {
                    const value = chart.value(stat);
                    return (
                      <li key={stat.month} className="grid grid-cols-[5.5rem_minmax(0,1fr)_6rem] items-center gap-3">
                        <span className="text-stone-600">{monthName(stat.month)}</span>
                        <span aria-hidden="true" className="h-6 border-l border-stone-300">
                          <span className="block h-full rounded-r-[3px] bg-brand" style={{ width: `${(value / chart.max) * 100}%` }} />
                        </span>
                        <span className={`whitespace-nowrap text-right tabular-nums ${value ? 'font-semibold text-stone-900' : 'text-stone-400'}`}>{chart.label(value)}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          <section className="panel overflow-x-auto">
            <h2 className="px-5 pt-5 text-lg font-bold text-stone-900">{t('admin.reports.monthlyOverview')} {selectedYear}</h2>
            <table className="mt-3 w-full text-left">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="px-3 py-3 sm:px-5 font-semibold">{t('admin.reports.month')}</th>
                  <th className="px-3 py-3 sm:px-5 text-right font-semibold">{t('admin.reports.bookingsCount')}</th>
                  <th className="px-3 py-3 sm:px-5 text-right font-semibold">{t('admin.reports.nights')}</th>
                  <th className="px-3 py-3 sm:px-5 text-right font-semibold">{t('admin.reports.sales')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {monthlyStats.map(stat => (
                  <tr key={stat.month}>
                    <td className="px-3 py-3 sm:px-5 font-semibold text-stone-900">{monthName(stat.month)}</td>
                    <td className="px-3 py-3 sm:px-5 text-right tabular-nums text-stone-700">{stat.count}</td>
                    <td className="px-3 py-3 sm:px-5 text-right tabular-nums text-stone-700">{stat.nights}</td>
                    <td className="whitespace-nowrap px-3 py-3 sm:px-5 text-right font-semibold tabular-nums text-stone-900">{money(stat.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </>
  );
}
