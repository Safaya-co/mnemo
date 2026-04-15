'use client';

import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { deleteDeck } from '@mnemo/shared/api';

export function DeckActions({ deckId }: { deckId: string }) {
  const router = useRouter();
  const supabase = createClient();

  const { mutate, isPending } = useMutation({
    mutationFn: () => deleteDeck(supabase as never, deckId),
    onSuccess: () => router.refresh(),
  });

  return (
    <button
      onClick={() => mutate()}
      disabled={isPending}
      className="text-xs text-red-400 hover:text-red-600 transition-colors disabled:opacity-50"
    >
      {isPending ? 'Suppression…' : 'Supprimer'}
    </button>
  );
}
