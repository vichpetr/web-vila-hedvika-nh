'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

export default function UsersClient({ users, currentUserId }: { users: any[], currentUserId: string }) {
  const router = useRouter();

  const handleRoleChange = async (userId: string, role: string) => {
    try {
      const response = await fetch('/api/admin/update-user-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role })
      });
      if (response.ok) {
        router.refresh();
      } else {
        const data = await response.json() as { error?: string };
        alert(data.error || 'Chyba při aktualizaci role.');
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
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Uživatel</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Email</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Role</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Akce</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {users.map((u: any) => (
              <tr key={u.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="text-sm font-semibold text-stone-900">{u.name || 'Nepojmenovaný'}</div>
                  <div className="text-[10px] text-stone-400 font-mono">{u.id}</div>
                </td>
                <td className="px-6 py-4 text-sm text-stone-600">
                  {u.email}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                    u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-stone-100 text-stone-600'
                  }`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm">
                  {u.id !== currentUserId && (
                    <select 
                      className="bg-stone-50 border border-stone-200 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-stone-500 outline-none"
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    >
                      <option value="user">Uživatel</option>
                      <option value="admin">Administrátor</option>
                    </select>
                  )}
                  {u.id === currentUserId && <span className="text-[10px] text-stone-400 italic">Váš účet</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
