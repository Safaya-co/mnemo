import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { NewDeckForm } from './new-deck-form';

export default async function NewDeckPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  return (
    <div className="max-w-lg mx-auto p-8">
      <h1 className="text-2xl font-bold mb-8">Nouveau deck</h1>
      <NewDeckForm userId={user.id} />
    </div>
  );
}
