'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Route } from 'next';
import type { AIProvider } from '@mnemo/shared/types';
import { AI_PROVIDERS } from '@mnemo/shared/types';

type Usage = { used: number; limit: number; remaining: number; isPro?: boolean };

export function GenerateCardsForm({ deckId }: { deckId: string }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [provider, setProvider] = useState<AIProvider>('gemini');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<{ count: number; provider: string; model: string; duration: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [usage, setUsage] = useState<Usage | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/ai/usage')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setUsage({
            used: data.used,
            limit: data.limit,
            remaining: data.remaining,
            isPro: data.isPro,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const limitReached =
    usage !== null && !usage.isPro && usage.remaining <= 0;
  const showCounter = usage !== null && !usage.isPro;

  const hasContent = content.trim().length >= 20 || file !== null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.type.includes('pdf') && !selected.name.endsWith('.pdf')) {
      setError('Seuls les fichiers PDF sont acceptés');
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError('Le fichier ne doit pas dépasser 10 Mo');
      return;
    }

    setFile(selected);
    setError(null);
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasContent) return;

    setGenerating(true);
    setError(null);
    setResult(null);

    try {
      let res: Response;

      if (file) {
        // Envoi multipart avec le PDF
        const formData = new FormData();
        formData.append('deck_id', deckId);
        formData.append('provider', provider);
        formData.append('file', file);
        if (content.trim()) {
          formData.append('content', content.trim());
        }

        res = await fetch('/api/ai/generate', {
          method: 'POST',
          body: formData,
        });
      } else {
        // Envoi JSON classique (texte seul)
        res = await fetch('/api/ai/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deck_id: deckId,
            content: content.trim(),
            provider,
          }),
        });
      }

      const response = await res.json();
      if (!res.ok) {
        if (response.usage) {
          setUsage((prev) => ({ ...prev, ...response.usage }));
        }
        throw new Error(response.error ?? 'Erreur lors de la génération');
      }

      setResult({
        count: response.cards.length,
        provider: response.provider,
        model: response.model,
        duration: Math.round(response.duration_ms / 1000),
      });

      if (response.usage) {
        setUsage((prev) => ({ ...prev, ...response.usage }));
      }

      setContent('');
      removeFile();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la génération');
    } finally {
      setGenerating(false);
    }
  };

  if (!expanded) {
    return (
      <div className="space-y-2">
        <button
          onClick={() => setExpanded(true)}
          className="w-full text-sm px-4 py-3 rounded-xl border-2 border-dashed border-gray-200 text-gray-500 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
        >
          ✨ Générer des cartes avec l&apos;IA
        </button>
        {showCounter && usage ? (
          <p className="text-xs text-center text-gray-400">
            {usage.used}/{usage.limit} cartes IA utilisées ce mois ·{' '}
            <Link
              href={'/pricing' as Route}
              className="underline hover:text-indigo-600"
            >
              Passer à Pro
            </Link>
          </p>
        ) : null}
        {usage?.isPro ? (
          <p className="text-xs text-center text-indigo-500">
            ✨ Compte Pro · Générations illimitées
          </p>
        ) : null}
      </div>
    );
  }

  if (limitReached) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="text-2xl">🔒</div>
          <div className="flex-1">
            <h3 className="font-semibold text-amber-900">
              Limite atteinte — {usage?.used}/{usage?.limit} cartes IA ce mois
            </h3>
            <p className="text-sm text-amber-800 mt-1">
              Tu as utilisé toutes tes générations IA gratuites pour ce mois. Reprends
              au début du mois prochain, ou passe à Pro pour des générations illimitées.
            </p>
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <Link
            href={'/pricing' as Route}
            className="flex-1 px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-center transition-colors"
          >
            Passer à Pro
          </Link>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="px-4 py-2 text-sm border border-amber-300 text-amber-800 rounded-lg hover:bg-amber-100 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleGenerate} className="bg-white border border-indigo-200 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-gray-900">✨ Génération IA</h3>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="text-xs text-gray-400 hover:text-gray-600"
        >
          Fermer
        </button>
      </div>

      {showCounter && usage ? (
        <div className="flex items-center justify-between bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 text-xs">
          <span className="text-indigo-700">
            <span className="font-semibold">{usage.remaining}</span> carte
            {usage.remaining !== 1 ? 's' : ''} IA restante{usage.remaining !== 1 ? 's' : ''} ce mois
            <span className="text-indigo-400"> ({usage.used}/{usage.limit})</span>
          </span>
          <Link
            href={'/pricing' as Route}
            className="text-indigo-600 font-medium hover:text-indigo-800 transition-colors"
          >
            Passer à Pro →
          </Link>
        </div>
      ) : null}
      {usage?.isPro ? (
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg px-3 py-2 text-xs text-indigo-700">
          ✨ Compte Pro · Générations IA illimitées
        </div>
      ) : null}

      <div>
        <label htmlFor="ai-content" className="block text-sm font-medium text-gray-700 mb-1">
          Texte source
        </label>
        <textarea
          id="ai-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Collez ici le contenu de votre cours, un résumé, des notes… L'IA créera des flashcards à partir de ce texte."
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[120px] resize-y"
          minLength={20}
        />
        <p className="text-xs text-gray-400 mt-1">{content.length} caractères {!file ? '(minimum 20)' : ''}</p>
      </div>

      {/* PDF upload */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Ou déposez un document PDF
        </label>
        {file ? (
          <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-3">
            <svg className="w-5 h-5 text-indigo-500 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
            </svg>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-indigo-700 truncate">{file.name}</p>
              <p className="text-xs text-indigo-500">{(file.size / 1024).toFixed(0)} Ko</p>
            </div>
            <button
              type="button"
              onClick={removeFile}
              className="text-indigo-400 hover:text-red-500 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ) : (
          <label
            htmlFor="ai-file"
            className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/50 transition-colors"
          >
            <svg className="w-6 h-6 text-gray-400 mb-1" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
            </svg>
            <p className="text-xs text-gray-500">Cliquez ou glissez un PDF (max 10 Mo)</p>
            <input
              ref={fileInputRef}
              id="ai-file"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
      </div>

      <div>
        <label htmlFor="ai-provider" className="block text-sm font-medium text-gray-700 mb-1">
          Fournisseur IA
        </label>
        <select
          id="ai-provider"
          value={provider}
          onChange={(e) => setProvider(e.target.value as AIProvider)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {Object.values(AI_PROVIDERS).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.defaultModel})
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-400 mt-1">
          Votre clé perso sera utilisée si configurée, sinon la clé plateforme.
        </p>
      </div>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}

      {result ? (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <p className="text-sm text-green-700">
            {result.count} carte{result.count !== 1 ? 's' : ''} générée{result.count !== 1 ? 's' : ''} avec {result.provider} ({result.model}) en {result.duration}s.
          </p>
          <p className="text-xs text-green-600 mt-1">
            Les cartes portent le badge « IA — à vérifier » jusqu'à validation manuelle.
          </p>
        </div>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={generating || !hasContent}
          className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
        >
          {generating ? 'Génération en cours…' : 'Générer les cartes'}
        </button>
      </div>
    </form>
  );
}
