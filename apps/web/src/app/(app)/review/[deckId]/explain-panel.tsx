'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Route } from 'next';

type ExplainState =
  | { status: 'loading' }
  | {
      status: 'success';
      explanation: string;
      sourceText: string | null;
      sourcePage: number | null;
    }
  | { status: 'pro_required' }
  | { status: 'error'; message: string };

export function ExplainPanel({
  cardId,
  onClose,
}: {
  cardId: string;
  onClose: () => void;
}) {
  const [state, setState] = useState<ExplainState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        const res = await fetch('/api/ai/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ card_id: cardId }),
        });

        const data = await res.json();

        if (cancelled) return;

        if (res.status === 402 || data.code === 'PRO_REQUIRED') {
          setState({ status: 'pro_required' });
          return;
        }

        if (!res.ok) {
          setState({
            status: 'error',
            message: data.error ?? 'Erreur lors de l\'explication',
          });
          return;
        }

        setState({
          status: 'success',
          explanation: data.explanation,
          sourceText: data.source_text ?? null,
          sourcePage: data.source_page ?? null,
        });
      } catch (err) {
        if (cancelled) return;
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Erreur réseau',
        });
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [cardId]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">💡</span>
            <h2 className="font-semibold text-gray-900">Pourquoi ?</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Fermer"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-5 py-5">
          {state.status === 'loading' ? (
            <div className="space-y-2">
              <div className="h-4 w-5/6 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-4/6 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-3/5 animate-pulse rounded bg-gray-200" />
              <p className="pt-2 text-xs text-gray-400">Le tuteur réfléchit…</p>
            </div>
          ) : null}

          {state.status === 'success' ? (
            <div className="space-y-4">
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-gray-800">
                {state.explanation}
              </p>
              {state.sourceText ? (
                <div className="rounded-lg border-l-4 border-indigo-300 bg-indigo-50/60 px-4 py-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                    <span aria-hidden="true">📖</span>
                    <span>
                      Source
                      {state.sourcePage ? ` · page ${state.sourcePage}` : ''}
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-sm italic leading-relaxed text-gray-700">
                    « {state.sourceText} »
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {state.status === 'pro_required' ? (
            <div className="space-y-4">
              <p className="text-sm text-gray-700">
                Le tuteur <span className="font-semibold">« Pourquoi ? »</span> est
                disponible pour les abonnés Pro. Il t&apos;explique chaque carte ratée
                avec une astuce de mémorisation personnalisée.
              </p>
              <Link
                href={'/pricing' as Route}
                className="block w-full rounded-lg bg-indigo-600 py-3 text-center font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Découvrir Pro
              </Link>
            </div>
          ) : null}

          {state.status === 'error' ? (
            <p className="text-sm text-red-600">{state.message}</p>
          ) : null}
        </div>

        <div className="border-t border-gray-100 bg-gray-50 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
