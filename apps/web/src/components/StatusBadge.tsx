import React from 'react';

const STYLES: Record<string, string> = {
  paid: 'bg-paid-soft text-paid',
  cancelled: 'bg-stone-100 text-stone-500',
};

/** One look for a reservation's state everywhere: administration and the guest's own bookings. */
export default function StatusBadge({ status, title, children }: { status: string; title?: string; children: React.ReactNode }) {
  return (
    <span title={title} className={`inline-block whitespace-nowrap rounded-md px-2.5 py-1 text-sm font-semibold ${STYLES[status] ?? 'bg-due-soft text-due'}`}>
      {children}
    </span>
  );
}
