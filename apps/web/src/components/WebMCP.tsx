'use client';

import { useEffect } from 'react';

// WebMCP shim: exposes real, truthful tools to agents that support
// navigator.modelContext. Both tools call actual endpoints — no fabricated actions.
export default function WebMCP() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('modelContext' in navigator)) return;
    const nav = navigator as Navigator & {
      modelContext?: { provideContext?: (context: unknown) => void };
    };
    if (!nav.modelContext?.provideContext) return;

    try {
      nav.modelContext.provideContext({
        tools: [
          {
            name: 'check_availability',
            description:
              'Zjistit obsazené termíny, sezónu a cenu za noc pro Vilu Hedvika (celý dům, až 6 osob, Nové Hrady u Litomyšle).',
            inputSchema: { type: 'object', properties: {} },
            execute: async () => {
              const res = await fetch('/api/availability');
              const data = await res.json();
              return { content: [{ type: 'text', text: JSON.stringify(data) }] };
            },
          },
          {
            name: 'get_reviews',
            description: 'Získat souhrnné recenze hostů (Google + Mapy.cz) jako JSON.',
            inputSchema: { type: 'object', properties: {} },
            execute: async () => {
              const res = await fetch('https://web-vila-hedvika-nh-cron.petr-c3c.workers.dev/reviews');
              const data = await res.json();
              return { content: [{ type: 'text', text: JSON.stringify(data) }] };
            },
          },
        ],
      });
    } catch (e) {
      console.warn('Failed to provide WebMCP context', e);
    }
  }, []);

  return null;
}
