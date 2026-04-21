'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import { SESSION_DURATIONS_MINUTES } from '@mnemo/shared/constants';

const CARDS_PER_MINUTE = 2; // ~2 cartes/min en moyenne

export function ReviewLauncher({
  deckId,
  dueCount,
}: {
  deckId: string;
  dueCount: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
      >
        Réviser
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Fermer"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full z-20 mt-2 w-64 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
            <div className="border-b border-gray-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Durée de la session
            </div>
            <Link
              href={`/review/${deckId}` as Route}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
            >
              <div>
                <div className="text-sm font-semibold text-gray-900">
                  Session libre
                </div>
                <div className="text-xs text-gray-500">
                  {dueCount > 0 ? `${dueCount} carte${dueCount > 1 ? 's' : ''} dues` : 'Toutes les cartes'}
                </div>
              </div>
              <span className="text-gray-400">→</span>
            </Link>
            {SESSION_DURATIONS_MINUTES.map((minutes) => {
              const estimatedCards = Math.min(dueCount || 999, minutes * CARDS_PER_MINUTE);
              return (
                <Link
                  key={minutes}
                  href={`/review/${deckId}?limit=${estimatedCards}` as Route}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between border-t border-gray-100 px-4 py-3 hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-gray-900">
                      {minutes} min
                    </div>
                    <div className="text-xs text-gray-500">
                      ~{estimatedCards} carte{estimatedCards > 1 ? 's' : ''}
                    </div>
                  </div>
                  <span className="text-gray-400">→</span>
                </Link>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
