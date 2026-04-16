'use client';

import { useState, useEffect, useCallback } from 'react';
import type { AIProvider, UserAPIKey } from '@mnemo/shared/types';
import { AI_PROVIDERS } from '@mnemo/shared/types';

type KeysState = {
  keys: UserAPIKey[];
  loading: boolean;
  error: string | null;
};

export function ApiKeysManager() {
  const [state, setState] = useState<KeysState>({ keys: [], loading: true, error: null });
  const [addingProvider, setAddingProvider] = useState<AIProvider | null>(null);

  const loadKeys = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await fetch('/api/ai/keys');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Erreur de chargement');
      setState({ keys: data.keys as UserAPIKey[], loading: false, error: null });
    } catch (err) {
      setState((s) => ({
        ...s,
        loading: false,
        error: err instanceof Error ? err.message : 'Erreur de chargement',
      }));
    }
  }, []);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  const handleDelete = async (keyId: string) => {
    try {
      const res = await fetch(`/api/ai/keys/${keyId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Erreur lors de la suppression');
      }
      setState((s) => ({
        ...s,
        keys: s.keys.filter((k) => k.id !== keyId),
      }));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la suppression');
    }
  };

  const handleSave = async (provider: AIProvider, apiKey: string, label: string) => {
    const res = await fetch('/api/ai/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, api_key: apiKey, label: label || undefined }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'Erreur lors de la sauvegarde');
    setAddingProvider(null);
    await loadKeys();
  };

  const providers = Object.values(AI_PROVIDERS);
  const configuredProviders = new Set(state.keys.map((k) => k.provider));

  return (
    <div className="space-y-4">
      {/* Clés existantes */}
      {state.loading ? (
        <p className="text-sm text-gray-400">Chargement…</p>
      ) : state.error ? (
        <p className="text-sm text-red-500">{state.error}</p>
      ) : (
        <>
          {state.keys.length > 0 ? (
            <div className="space-y-3">
              {state.keys.map((key) => (
                <ApiKeyCard key={key.id} apiKey={key} onDelete={() => handleDelete(key.id)} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 py-4">Aucune clé API configurée.</p>
          )}
        </>
      )}

      {/* Formulaire d'ajout */}
      {addingProvider ? (
        <AddKeyForm
          provider={addingProvider}
          onCancel={() => setAddingProvider(null)}
          onSave={handleSave}
        />
      ) : (
        <div className="flex flex-wrap gap-2 pt-2">
          {providers.map((p) => (
            <button
              key={p.id}
              onClick={() => setAddingProvider(p.id)}
              disabled={configuredProviders.has(p.id)}
              className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 hover:border-blue-400 hover:text-blue-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              + {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ApiKeyCard({ apiKey, onDelete }: { apiKey: UserAPIKey; onDelete: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const provider = AI_PROVIDERS[apiKey.provider];

  return (
    <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-4">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900">{provider?.name ?? apiKey.provider}</span>
          <span className="text-xs text-gray-400 font-mono">{apiKey.key_hint}</span>
        </div>
        {apiKey.label ? (
          <p className="text-xs text-gray-500 mt-0.5">{apiKey.label}</p>
        ) : null}
      </div>
      <button
        onClick={async () => {
          setDeleting(true);
          await onDelete();
          setDeleting(false);
        }}
        disabled={deleting}
        className="text-xs text-red-500 hover:text-red-700 transition-colors disabled:opacity-50"
      >
        {deleting ? 'Suppression…' : 'Supprimer'}
      </button>
    </div>
  );
}

function AddKeyForm({
  provider,
  onCancel,
  onSave,
}: {
  provider: AIProvider;
  onCancel: () => void;
  onSave: (provider: AIProvider, apiKey: string, label: string) => Promise<void>;
}) {
  const [apiKey, setApiKey] = useState('');
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const providerInfo = AI_PROVIDERS[provider];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave(provider, apiKey, label);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
      <h3 className="font-medium text-gray-900">Ajouter une clé {providerInfo.name}</h3>

      <div>
        <label htmlFor="api-key" className="block text-sm font-medium text-gray-700 mb-1">
          Clé API
        </label>
        <input
          id="api-key"
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={provider === 'gemini' ? 'AIza...' : provider === 'openai' ? 'sk-...' : 'Votre clé API'}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
          minLength={10}
          autoComplete="off"
        />
        <p className="text-xs text-gray-400 mt-1">
          La clé sera testée puis chiffrée avant d'être stockée. Elle ne sera jamais affichée en clair.
        </p>
      </div>

      <div>
        <label htmlFor="key-label" className="block text-sm font-medium text-gray-700 mb-1">
          Libellé (optionnel)
        </label>
        <input
          id="key-label"
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Mon abonnement personnel"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoComplete="off"
        />
      </div>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={saving || apiKey.length < 10}
          className="px-4 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
        >
          {saving ? 'Test et sauvegarde…' : 'Tester et sauvegarder'}
        </button>
      </div>
    </form>
  );
}
