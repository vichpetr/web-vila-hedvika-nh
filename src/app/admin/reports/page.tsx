import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import Link from "next/link";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
	const { user } = await validateRequest();
	if (!user || user.role !== "admin") {
		return redirect("/api/auth/login/google");
	}

  const { year } = await searchParams;
  const selectedYear = parseInt(year || new Date().getFullYear().toString());
  const db = getDB();

  // Get current season settings
  const { results: seasonSettings } = await db.prepare("SELECT * FROM settings WHERE key IN ('season_start', 'season_end')").all();
  const settingsMap = Object.fromEntries(seasonSettings.map((s: any) => [s.key, s.value]));

  const seasonStart = settingsMap['season_start'] || "04-01";
  const seasonEnd = settingsMap['season_end'] || "09-30";

  // Build dates for SQL query
  const seasonStartDate = `${selectedYear}-${seasonStart}`;
  const seasonEndDate = `${selectedYear}-${seasonEnd}`;

  // Fetch all reservations
  const { results: reservations } = await db.prepare(
    "SELECT * FROM reservations WHERE date_from >= ? AND date_from <= ? AND status != 'cancelled'"
  ).bind(seasonStartDate, seasonEndDate).all();

  // Calculations
  let totalNights = 0;
  let totalRevenue = 0;
  let confirmedBookings = 0;
  let futureBookingsCount = 0;
  const nowStr = new Date().toISOString().split('T')[0];

  const months = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];
  const monthlyStats = Array(12).fill(0).map(() => ({ nights: 0, revenue: 0 }));

  reservations.forEach((res: any) => {
    const start = new Date(res.date_from);
    const end = new Date(res.date_to);
    const nights = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    
    totalNights += nights;
    totalRevenue += (res.price || 0);
    confirmedBookings++;
    if (res.date_from >= nowStr) futureBookingsCount++;

    const monthIdx = start.getMonth();
    monthlyStats[monthIdx].nights += nights;
    monthlyStats[monthIdx].revenue += (res.price || 0);
  });

  const currentYear = new Date().getFullYear();
  const availableYears = [currentYear - 1, currentYear, currentYear + 1];

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-stone-900">Administrace</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-stone-600">Přihlášen jako: <strong>{user.email}</strong></span>
            <form method="POST" action="/api/auth/logout">
              <button className="bg-stone-200 hover:bg-stone-300 text-stone-700 px-4 py-2 rounded-md text-sm transition-colors">Odhlásit</button>
            </form>
          </div>
        </div>

        {/* Admin Tabs */}
        <div className="flex space-x-1 bg-stone-200/50 p-1 rounded-xl mb-8 w-fit overflow-x-auto">
          <Link href="/admin" className="text-stone-600 hover:text-stone-900 px-6 py-2 rounded-lg text-sm font-medium transition-all">
            Rezervace
          </Link>
          <Link href="/admin/settings" className="text-stone-600 hover:text-stone-900 px-6 py-2 rounded-lg text-sm font-medium transition-all">
            Nastavení systému
          </Link>
          <Link href="/admin/users" className="text-stone-600 hover:text-stone-900 px-6 py-2 rounded-lg text-sm font-medium transition-all">
            Uživatelé
          </Link>
          <Link href="/admin/reports" className="bg-white text-stone-900 px-6 py-2 rounded-lg text-sm font-bold shadow-sm">
            Reporty
          </Link>
        </div>

        {/* Year Selection */}
        <div className="flex items-center gap-4 mb-8">
          <span className="text-sm font-medium text-stone-500">Zvolit rok:</span>
          <div className="flex bg-stone-200/30 p-1 rounded-lg">
            {availableYears.map(y => (
              <Link 
                key={y}
                href={`/admin/reports?year=${y}`}
                className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
                  selectedYear === y ? 'bg-stone-800 text-white shadow-sm' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {y}
              </Link>
            ))}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
            <p className="text-sm text-stone-500 mb-1">Celkem nocí ({selectedYear})</p>
            <p className="text-3xl font-bold text-stone-900">{totalNights}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
            <p className="text-sm text-stone-500 mb-1">Příjmy ({selectedYear})</p>
            <p className="text-3xl font-bold text-stone-900">{totalRevenue.toLocaleString('cs-CZ')} Kč</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
            <p className="text-sm text-stone-500 mb-1">Počet rezervací</p>
            <p className="text-3xl font-bold text-stone-900">{confirmedBookings}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
            <p className="text-sm text-stone-500 mb-1">Budoucí rezervace</p>
            <p className="text-3xl font-bold text-stone-800">{futureBookingsCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
          <div className="p-6 border-b border-stone-100">
            <h2 className="text-xl font-bold text-stone-900">Měsíční přehled sezóny {selectedYear}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50">
                  <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Měsíc</th>
                  <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Počet nocí</th>
                  <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Tržba</th>
                  <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Obsazenost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {monthlyStats.map((stat, idx) => {
                  const monthNum = idx + 1;
                  const startMonth = parseInt(seasonStart.split('-')[0]);
                  const endMonth = parseInt(seasonEnd.split('-')[0]);
                  if (stat.nights === 0 && (monthNum < startMonth || monthNum > endMonth)) return null;
                  
                  const daysInMonth = new Date(selectedYear, idx + 1, 0).getDate();
                  const occupancy = Math.round((stat.nights / daysInMonth) * 100);
                  
                  return (
                    <tr key={idx} className="hover:bg-stone-50/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-stone-900">{months[idx]}</td>
                      <td className="px-6 py-4 text-stone-600">{stat.nights}</td>
                      <td className="px-6 py-4 text-stone-600 font-semibold">{stat.revenue.toLocaleString('cs-CZ')} Kč</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-stone-100 rounded-full overflow-hidden">
                            <div className="h-full bg-stone-800" style={{ width: `${Math.min(occupancy, 100)}%` }}></div>
                          </div>
                          <span className="text-xs text-stone-500">{occupancy}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
	);
}
