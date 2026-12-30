'use client';

import React, { useEffect, useState } from 'react';
import { Check, Palette, X } from 'lucide-react';
import { COLOR_SCHEMES, SCHEME_COOKIE, SCHEME_PARAM, findScheme, schemeVars } from '@/lib/colorSchemes';

function apply(id: string) {
  const scheme = findScheme(id);
  if (!scheme) return;
  for (const [name, value] of Object.entries(schemeVars(scheme))) document.documentElement.style.setProperty(name, value);
  document.cookie = `${SCHEME_COOKIE}=${id}; path=/; max-age=2592000; samesite=lax`;
}

/** Preview-only switch between the proposed colour schemes; see colorSchemes.ts. */
export default function SchemePicker({ initial }: { initial: string }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(initial);

  // A shared link carries the scheme in the address, so the other person sees the same colours.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get(SCHEME_PARAM);
    if (!id || !findScheme(id)) return;
    apply(id);
    setCurrent(id);
  }, []);

  const pick = (id: string) => {
    apply(id);
    setCurrent(id);
    const url = new URL(window.location.href);
    url.searchParams.set(SCHEME_PARAM, id);
    window.history.replaceState(window.history.state, '', url);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-0 top-1/2 z-50 flex min-h-12 -translate-y-1/2 items-center gap-2 rounded-l-md border border-r-0 border-stone-400 bg-white px-3 font-semibold text-stone-900 hover:bg-stone-100"
      >
        <Palette aria-hidden="true" className="h-5 w-5" />
        Barvy
      </button>
    );
  }

  return (
    <aside aria-label="Barevná schémata" className="fixed right-0 top-1/2 z-50 max-h-[90vh] w-72 -translate-y-1/2 overflow-y-auto rounded-l-xl border border-r-0 border-stone-400 bg-white p-3 text-stone-900">
      <div className="flex items-center justify-between pl-2">
        <h2 className="font-bold">Barevná schémata</h2>
        <button type="button" onClick={() => setOpen(false)} aria-label="Zavřít výběr barev" className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-stone-100">
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
      <ul>
        {COLOR_SCHEMES.map(({ id, name, colors }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => pick(id)}
              aria-pressed={id === current}
              className={`flex min-h-11 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-stone-100 ${id === current ? 'font-bold' : ''}`}
            >
              <span aria-hidden="true" className="flex h-7 w-16 shrink-0 overflow-hidden rounded-[3px] border border-stone-300">
                <span className="flex-[2]" style={{ background: colors.surface }} />
                <span className="flex-1" style={{ background: colors.tint }} />
                <span className="flex-1" style={{ background: colors.brand }} />
              </span>
              <span className="flex-1 leading-tight">{name}</span>
              {id === current && <Check aria-hidden="true" className="h-5 w-5 shrink-0" />}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
