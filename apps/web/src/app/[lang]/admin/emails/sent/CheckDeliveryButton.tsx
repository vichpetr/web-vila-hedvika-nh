'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';
import { toast } from '@/components/Toaster';

export default function CheckDeliveryButton({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(false);

  const check = async () => {
    setIsChecking(true);
    try {
      const response = await fetch('/api/admin/check-delivery', { method: 'POST' });
      const data = await response.json().catch(() => ({})) as { updated?: number; message?: string };
      if (response.ok) {
        toast(data.updated ? t('admin.sentEmails.checkUpdated').replace('{count}', String(data.updated)) : t('admin.sentEmails.checkNothing'), 'success');
        router.refresh();
      } else {
        toast(`${t('admin.sentEmails.checkError')} ${data.message ?? ''}`, 'error');
      }
    } catch {
      toast(t('admin.connectionError'), 'error');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <button type="button" onClick={check} disabled={isChecking} className="btn btn-outline">
      {isChecking && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
      {t('admin.sentEmails.check')}
    </button>
  );
}
