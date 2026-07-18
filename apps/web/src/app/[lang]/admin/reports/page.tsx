import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminDashboardHeader from "../AdminDashboardHeader";
import { getTranslations } from "@/i18n/utils";

export const runtime = "edge";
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

  const selectedYear = year || new Date().getFullYear().toString();
  const db = getDB();
  
  if (!db) {
    return (
      <div className="py-12 bg-stone-50 min-h-screen">
        <AdminDashboardHeader email={user.email} lang={lang as any} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white p-8 rounded-xl shadow-sm border border-stone-200">
            <p className="text-stone-500 italic">Database not available.</p>
          </div>
        </div>
      </div>
    );
  }

  const { results: reservations } = await db.prepare(
    "SELECT * FROM reservations WHERE status IN ('paid', 'reserved') AND strftime('%Y', date_from) = ? ORDER BY date_from ASC"
  ).bind(selectedYear).all();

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
  }).filter(m => m.count > 0 || (m.month >= 4 && m.month <= 10)); // Show only season or active months

  const maxRevenue = Math.max(...monthlyStats.map(m => m.revenue), 1);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const maxNights = Math.max(...monthlyStats.map(m => m.nights), 1);

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <AdminDashboardHeader email={user.email} lang={lang as any} />
      
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Year Selector */}
        <div className="flex justify-end items-center gap-4">
          <label className="text-sm font-medium text-stone-600">{t('admin.reports.selectYear')}:</label>
          <div className="flex gap-2">
            {['2025', '2026'].map(y => (
              <a 
                key={y}
                href={`/${lang}/admin/reports?year=${y}`}
                className={`px-4 py-2 rounded-lg text-sm transition-all ${
                  selectedYear === y ? 'bg-stone-800 text-white shadow-md' : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
                }`}
              >
                {y}
              </a>
            ))}
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-200">
            <h3 className="text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">{t('admin.reports.revenue')}</h3>
            <div className="text-3xl font-black text-stone-900">{totalRevenue.toLocaleString(t('common.locale'))} {t('common.currency')}</div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-200">
            <h3 className="text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">{t('admin.reports.totalNights')}</h3>
            <div className="text-3xl font-black text-stone-900">{totalNights}</div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-200">
            <h3 className="text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">{t('admin.reports.bookingsCount')}</h3>
            <div className="text-3xl font-black text-stone-900">{reservations.length}</div>
          </div>
        </div>

        {/* Visual Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Revenue Chart */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-200">
            <h3 className="text-stone-800 font-bold mb-8">{t('admin.reports.revenue')} ({selectedYear})</h3>
            <div className="flex items-end gap-2 h-48">
              {monthlyStats.map(stat => (
                <div key={stat.month} className="flex-1 flex flex-col items-center gap-2 group relative">
                  <div 
                    className="w-full bg-stone-100 group-hover:bg-stone-200 transition-all rounded-t-sm relative flex flex-col justify-end"
                    style={{ height: '100%' }}
                  >
                    <div 
                      className="w-full bg-stone-800 rounded-t-sm transition-all duration-500"
                      style={{ height: `${(stat.revenue / maxRevenue) * 100}%` }}
                    />
                    {/* Tooltip */}
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-stone-900 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                      {stat.revenue.toLocaleString(t('common.locale'))} {t('common.currency')}
                    </div>
                  </div>
                  <span className="text-[10px] text-stone-500 font-bold uppercase">
                    {new Date(2000, stat.month - 1).toLocaleString(t('common.locale'), { month: 'short' }).replace('.', '')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Nights Chart */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-200">
            <h3 className="text-stone-800 font-bold mb-8">{t('admin.reports.nights')} ({selectedYear})</h3>
            <div className="flex items-end gap-2 h-48">
              {monthlyStats.map(stat => (
                <div key={stat.month} className="flex-1 flex flex-col items-center gap-2 group relative">
                  <div 
                    className="w-full bg-stone-100 group-hover:bg-stone-50 transition-all rounded-t-sm relative flex flex-col justify-end"
                    style={{ height: '100%' }}
                  >
                    <div 
                      className="w-full bg-amber-500 rounded-t-sm transition-all duration-500"
                      style={{ height: `${(stat.nights / 31) * 100}%` }}
                    />
                     {/* Tooltip */}
                     <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-stone-900 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                      {stat.nights} {t('common.night.5_plus')}
                    </div>
                  </div>
                  <span className="text-[10px] text-stone-500 font-bold uppercase">
                    {new Date(2000, stat.month - 1).toLocaleString(t('common.locale'), { month: 'short' }).replace('.', '')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monthly Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
          <div className="px-8 py-6 border-b border-stone-100 flex justify-between items-center">
            <h2 className="font-bold text-stone-800">{t('admin.reports.monthlyOverview')} {selectedYear}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="px-8 py-4 text-xs font-bold text-stone-500 uppercase">{t('admin.reports.month')}</th>
                  <th className="px-8 py-4 text-xs font-bold text-stone-500 uppercase">{t('admin.reports.bookingsCount')}</th>
                  <th className="px-8 py-4 text-xs font-bold text-stone-500 uppercase">{t('admin.reports.nights')}</th>
                  <th className="px-8 py-4 text-xs font-bold text-stone-500 uppercase text-right">{t('admin.reports.sales')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {monthlyStats.map(stat => (
                  <tr key={stat.month} className="hover:bg-stone-50/50 transition-colors">
                    <td className="px-8 py-4 font-semibold text-stone-900">
                      {new Date(2000, stat.month - 1).toLocaleString(t('common.locale'), { month: 'long' })}
                    </td>
                    <td className="px-8 py-4 text-stone-600">{stat.count}</td>
                    <td className="px-8 py-4 text-stone-600">{stat.nights}</td>
                    <td className="px-8 py-4 text-stone-900 font-bold text-right">{stat.revenue.toLocaleString(t('common.locale'))} {t('common.currency')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
	);
}
