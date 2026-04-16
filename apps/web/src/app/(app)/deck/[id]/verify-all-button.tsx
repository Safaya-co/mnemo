'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { verifyAICardsBatch } from '@mnemo/shared/api';

export function VerifyAllButton({ cardIds }: { cardIds: string[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [verifying, setVerifying] = useState(false);

  if (cardIds.length === 0) return null;

  const handleVerifyAll = async () => {
    setVerifying(true);
    try {
      await verifyAICardsBatch(supabase as never, cardIds);
      router.refresh();
    } catch (err) {
      console.error('Erreur lors de la validation en batch:', err instanceof Error ? err.message : err);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <button
      onClick={handleVerifyAll}
      disabled={verifying}
      className="text-xs font-medium text-green-600 hover:text-green-800 border border-green-200 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
    >
      {verifying
        ? 'Validation…'
        : `✓ Tout valider (${cardIds.length} carte${cardIds.length !== 1 ? 's' : ''} IA)`}
    </button>
  );
}
