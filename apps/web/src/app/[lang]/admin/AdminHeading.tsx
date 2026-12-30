import React from 'react';

export default function AdminHeading({ title, note, children }: { title: string; note?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-stone-900">{title}</h1>
        {note && <p className="mt-1 text-stone-500">{note}</p>}
      </div>
      {children}
    </div>
  );
}
