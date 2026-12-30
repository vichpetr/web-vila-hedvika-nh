'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { getTranslations } from '@/i18n/utils';
import { toast } from '@/components/Toaster';

export default function UsersClient({ users: initialUsers, currentUserId, lang }: { users: any[], currentUserId: string, lang: string }) {
  const t = getTranslations(lang as any);
  const [users, setUsers] = React.useState(initialUsers);
  const router = useRouter();

  // Sync state when props change
  React.useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  const handleRoleChange = async (userId: string, role: string) => {
    // Optimistic update
    const previousUsers = [...users];
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role } : u));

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
        setUsers(previousUsers); // Rollback
        toast(data.error || 'Chyba při aktualizaci role.', 'error');
      }
    } catch (err) {
      setUsers(previousUsers); // Rollback
      toast('Chyba spojení.', 'error');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-[600px] md:w-full text-left border-collapse">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200">
              <th className="px-6 py-4 text-sm font-bold text-stone-500">{t('admin.user')}</th>
              <th className="px-6 py-4 text-sm font-bold text-stone-500">{t('booking.email')}</th>
              <th className="px-6 py-4 text-sm font-bold text-stone-500">{t('admin.role')}</th>
              <th className="px-6 py-4 text-sm font-bold text-stone-500">{t('admin.action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {users.map((u: any) => (
              <tr key={u.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="text-sm font-semibold text-stone-900">{u.name || t('common.unnamed')}</div>
                  <div className="text-sm text-stone-400 font-mono">{u.id}</div>
                </td>
                <td className="px-6 py-4 text-sm text-stone-600">
                  {u.email}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-md text-sm font-semibold ${
                    u.role === 'admin' ? 'bg-brand text-white' : 'bg-stone-100 text-stone-600'
                  }`}>
                    {u.role === 'admin' ? t('admin.role.admin') : t('admin.role.user')}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm">
                  {u.id !== currentUserId && (
                    <select 
                      className="field w-auto"
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    >
                      <option value="user">{t('admin.role.user')}</option>
                      <option value="admin">{t('admin.role.admin')}</option>
                    </select>
                  )}
                  {u.id === currentUserId && <span className="text-sm text-stone-400 italic">{t('admin.role.self')}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
