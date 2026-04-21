import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createServerClient } from '@supabase/ssr';
import { getStripe } from '@/lib/stripe/server';

/**
 * Webhook Stripe — ne peut pas utiliser le client cookie-based.
 * Utilise le service_role key pour bypasser RLS et mettre à jour n'importe quel user.
 */
function createServiceClient() {
  const url = process.env['NEXT_PUBLIC_SUPABASE_URL'];
  const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY non configuré pour les webhooks');
  }
  return createServerClient(url, serviceKey, {
    cookies: {
      getAll: () => [],
      setAll: () => {},
    },
  });
}

async function updateUserFromSubscription(
  supabase: ReturnType<typeof createServiceClient>,
  subscription: Stripe.Subscription,
): Promise<void> {
  const supabaseUserId = subscription.metadata['supabase_user_id'];
  const customerId =
    typeof subscription.customer === 'string'
      ? subscription.customer
      : subscription.customer.id;

  const isActive =
    subscription.status === 'active' || subscription.status === 'trialing';

  const update: Record<string, unknown> = {
    stripe_subscription_id: subscription.id,
    subscription_status: subscription.status,
    subscription_plan: isActive ? 'pro' : 'free',
    current_period_end: subscription.items.data[0]?.current_period_end
      ? new Date(subscription.items.data[0].current_period_end * 1000).toISOString()
      : null,
  };

  if (supabaseUserId) {
    await supabase.from('users').update(update).eq('id', supabaseUserId);
  } else {
    await supabase.from('users').update(update).eq('stripe_customer_id', customerId);
  }
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get('stripe-signature');
  const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET'];

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: 'Signature ou secret manquant' },
      { status: 400 },
    );
  }

  const rawBody = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Signature invalide';
    console.error('[stripe/webhook] Signature invalid:', message);
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const supabase = createServiceClient();

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        if (session.subscription) {
          const subscriptionId =
            typeof session.subscription === 'string'
              ? session.subscription
              : session.subscription.id;
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          await updateUserFromSubscription(supabase, subscription);
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        await updateUserFromSubscription(supabase, event.data.object);
        break;
      }
      default:
        // Ignore les autres events
        break;
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[stripe/webhook] Handler error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
