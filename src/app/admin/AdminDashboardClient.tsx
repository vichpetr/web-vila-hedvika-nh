'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminDashboardClient({ initialReservations }: { initialReservations: any[] }) {
  const [reservations, setReservations] = useState(initialReservations);
  const router = useRouter();

  const handleStatusChange = async (id: number, status: string) => {
    try {
      const response = await fetch('/api/admin/update-reservation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      if (response.ok) {
        router.refresh();
      } else {
        const data = await response.json() as { error?: string };
        alert(data.error || 'Chyba při aktualizaci stavu.');
      }
    } catch (err) {
      alert('Chyba spojení.');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200">
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Datum vytvoření</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Host</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Termín</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Cena & VS</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Stav</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Akce</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {reservations.map((res: any) => (
              <tr key={res.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-6 py-4 text-sm text-stone-500">
                  {new Date(res.created_at).toLocaleString('cs-CZ')}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-semibold text-stone-900">{res.first_name} {res.last_name}</div>
                  <div className="text-xs text-stone-500">{res.email}</div>
                  <div className="text-xs text-stone-500">{res.phone}</div>
                </td>
                <td className="px-6 py-4 text-sm text-stone-700 font-medium">
                  {new Date(res.date_from).toLocaleDateString('cs-CZ')} - {new Date(res.date_to).toLocaleDateString('cs-CZ')}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-bold text-stone-900">{res.price?.toLocaleString('cs-CZ')} Kč</div>
                  <div className="text-[10px] text-stone-500 uppercase tracking-tighter">VS: {res.variable_symbol}</div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                    res.status === 'paid' ? 'bg-green-100 text-green-700' : 
                    res.status === 'cancelled' ? 'bg-red-100 text-red-700' : 
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {res.status === 'reserved' ? 'Rezervováno' : res.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm">
                  <select 
                    className="status-select bg-stone-50 border border-stone-200 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-stone-500 outline-none"
                    value={res.status}
                    onChange={(e) => handleStatusChange(res.id, e.target.value)}
                  >
                    <option value="reserved">Rezervováno</option>
                    <option value="paid">Zaplaceno</option>
                    <option value="cancelled">Zrušeno</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
