'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { AIProvider } from '@mnemo/shared/types';
import { AI_PROVIDERS } from '@mnemo/shared/types';

export function GenerateCardsForm({ deckId }: { deckId: string }) {
  const router = useRouter();
  const supabase = createClient();

  const [content, setContent] = useState('');
  const [provider, setProvider] = useState<AIProvider>('gemini');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<{ count: number; provider: string; model: string; duration: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim().length < 20) return;

    setGenerating(true);
    setError(null);
    setResult(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('generate-cards', {
        body: {
          deck_id: deckId,
          content: content.trim(),
          provider,
        },
      });

      if (fnError) throw fnError;

      const response = data as {
        cards: unknown[];
        provider: string;
        model: string;
        duration_ms: number;
      };

      setResult({
        count: response.cards.length,
        provider: response.provider,
        model: response.model,
        duration: Math.round(response.duration_ms / 1000),
      });

      setContent('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la génération');
    } finally {
      setGenerating(false);
    }
  };

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="w-full text-sm px-4 py-3 rounded-xl border-2 border-dashed border-gray-200 text-gray-500 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
      >
        ✨ Générer des cartes avec l'IA
      </button>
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
          required
          minLength={20}
        />
        <p className="text-xs text-gray-400 mt-1">{content.length} caractères (minimum 20)</p>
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
          disabled={generating || content.trim().length < 20}
          className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
        >
          {generating ? 'Génération en cours…' : 'Générer les cartes'}
        </button>
      </div>
    </form>
  );
}
