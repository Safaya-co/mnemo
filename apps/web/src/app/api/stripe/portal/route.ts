import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const STRIPE_PROXY_URL =
  process.env['STRIPE_PROXY_URL'] ?? 'http://localhost:8101';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const origin =
      request.headers.get('origin') ??
      process.env['NEXT_PUBLIC_SITE_URL'] ??
      'http://localhost:3000';

    const response = await fetch(`${STRIPE_PROXY_URL}/portal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: user.id,
        return_url: `${origin}/settings`,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.detail ?? 'Erreur proxy Stripe' },
        { status: response.status },
      );
    }

    return NextResponse.json({ url: data.url });
  } catch (err) {
    console.error('[stripe/portal] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
