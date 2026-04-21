'use client';

import { useState, useTransition } from 'react';
import { joinWaitlist } from './actions';

export function WaitlistForm({ source = 'landing' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await joinWaitlist(formData);
      if (result.ok) {
        setStatus('success');
        setMessage('Merci ! On vous écrit dès qu\'une place se libère.');
        setEmail('');
      } else {
        setStatus('error');
        setMessage(result.error);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-md">
      <input type="hidden" name="source" value={source} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="email"
          name="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="votre@email.fr"
          disabled={isPending || status === 'success'}
          className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-base text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isPending || status === 'success'}
          className="rounded-lg bg-indigo-600 px-6 py-3 text-base font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
        >
          {isPending ? 'Envoi…' : status === 'success' ? 'Inscrit ✓' : 'Rejoindre la liste'}
        </button>
      </div>
      {message ? (
        <p
          className={`mt-3 text-sm ${
            status === 'success' ? 'text-green-600' : 'text-red-600'
          }`}
        >
          {message}
        </p>
      ) : null}
    </form>
  );
}
