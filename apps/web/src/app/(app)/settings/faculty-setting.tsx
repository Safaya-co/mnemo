'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { updateUser } from '@mnemo/shared/api';
import { FACULTIES } from '@mnemo/shared/constants';

export function FacultySetting({
  userId,
  initialFaculty,
}: {
  userId: string;
  initialFaculty: string | null;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [value, setValue] = useState<string>(initialFaculty ?? '');
  const [saved, setSaved] = useState(false);

  const { mutate: save, isPending } = useMutation({
    mutationFn: () =>
      updateUser(supabase as never, userId, { faculty: value || null }),
    onSuccess: () => {
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2000);
    },
  });

  const dirty = (initialFaculty ?? '') !== value;

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <select
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[280px]"
      >
        <option value="">— Choisir ma faculté —</option>
        {FACULTIES.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
            {f.city ? ` · ${f.city}` : ''}
          </option>
        ))}
      </select>

      <button
        onClick={() => save()}
        disabled={!dirty || isPending}
        className="text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg px-4 py-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {isPending ? 'Enregistrement…' : 'Enregistrer'}
      </button>

      {saved ? (
        <span className="text-xs text-green-600 font-medium">✓ Enregistré</span>
      ) : null}
    </div>
  );
}
