import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Route } from 'next';
import { createClient } from '@/lib/supabase/server';
import { logout } from '../(auth)/actions';
import { Providers } from '@/components/providers';
import { PostHogIdentify } from '@/components/posthog-identify';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <Providers>
      <PostHogIdentify userId={user.id} email={user.email} />
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <Link href={'/dashboard' as Route} className="font-bold text-lg text-blue-600">Mnemo</Link>
          <div className="flex items-center gap-4">
            <Link
              href={'/profile' as Route}
              className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
            >
              Profil
            </Link>
            <Link
              href={'/settings' as Route}
              className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
            >
              Paramètres
            </Link>
            <form>
              <button
                formAction={logout}
                className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
              >
                Déconnexion
              </button>
            </form>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </Providers>
  );
}
