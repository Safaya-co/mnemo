"""
Service proxy Stripe — gère la logique de paiement (Checkout, Customer Portal,
webhooks) et persiste l'état d'abonnement dans Supabase via service_role.

Endpoints consommés par apps/web Next.js (checkout + portal) et directement
par Stripe (webhooks — configurer l'URL du webhook vers ce service).
"""

import logging
import os
import traceback
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Header, Request
from pydantic import BaseModel

import stripe
from supabase import Client, create_client

logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s")
log = logging.getLogger("stripe-proxy")

# Charger les env vars depuis .env à la racine du monorepo
_env = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(_env)

app = FastAPI(title="Mnemo Stripe Proxy")


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _require_stripe_key() -> None:
    key = os.environ.get("STRIPE_SECRET_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="STRIPE_SECRET_KEY non configurée")
    stripe.api_key = key


def _supabase_service() -> Client:
    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        raise HTTPException(
            status_code=500,
            detail="NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant",
        )
    return create_client(url, key)


def _to_dict(obj) -> dict:
    """
    Convertit un StripeObject en dict Python pur (recursif).
    Les StripeObject ne supportent PAS .get() en tant que methode dict :
    leur __getattr__ intercepte 'get' et le traite comme une cle -> AttributeError.
    Il faut donc convertir avant de faire du .get() classique.
    """
    if hasattr(obj, "to_dict_recursive"):
        return obj.to_dict_recursive()
    if hasattr(obj, "to_dict"):
        return obj.to_dict()
    return dict(obj) if obj else {}


def _extract_period_end(subscription: dict) -> str | None:
    """
    API 2026-03-25.dahlia : current_period_end a ete deplace de la racine
    de Subscription vers chaque SubscriptionItem. On tente les deux.
    Attention : `subscription` doit etre un dict Python, pas un StripeObject.
    """
    ts = subscription.get("current_period_end")
    if not ts:
        items = subscription.get("items") or {}
        data = items.get("data") if isinstance(items, dict) else None
        if data and len(data) > 0:
            ts = data[0].get("current_period_end")

    if ts:
        return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()
    return None


def _update_user_from_subscription(supabase: Client, subscription) -> None:
    """
    Synchronise `public.users` depuis un objet Subscription Stripe.
    Mapping status → plan : active|trialing → 'pro', sinon 'free'.
    Accepte un StripeObject OU un dict : on normalise en dict.
    """
    sub = _to_dict(subscription)

    sub_id = sub["id"]
    metadata = sub.get("metadata") or {}
    supabase_user_id = metadata.get("supabase_user_id")

    customer = sub["customer"]
    customer_id = customer if isinstance(customer, str) else customer.get("id")

    status = sub["status"]
    is_active = status in ("active", "trialing")

    period_end = _extract_period_end(sub)

    update = {
        "stripe_subscription_id": sub_id,
        "subscription_status": status,
        "subscription_plan": "pro" if is_active else "free",
        "current_period_end": period_end,
    }

    log.info(
        f"Update user: sub_id={sub_id} customer={customer_id} "
        f"user_id={supabase_user_id} status={status} plan={update['subscription_plan']}"
    )

    query = supabase.table("users").update(update)
    if supabase_user_id:
        result = query.eq("id", supabase_user_id).execute()
    else:
        result = query.eq("stripe_customer_id", customer_id).execute()

    rows_updated = len(result.data) if result.data else 0
    log.info(f"Update DB: {rows_updated} ligne(s) mise(s) a jour")
    if rows_updated == 0:
        log.warning(
            f"AUCUNE ligne mise a jour. Verifier que l'user existe et que "
            f"stripe_customer_id={customer_id} est bien present dans users."
        )


# ---------------------------------------------------------------------------
# /checkout — créer une Checkout Session (appelé par Next.js après auth)
# ---------------------------------------------------------------------------
class CheckoutRequest(BaseModel):
    user_id: str
    email: str | None = None
    origin: str


class CheckoutResponse(BaseModel):
    url: str


@app.post("/checkout", response_model=CheckoutResponse)
async def checkout(req: CheckoutRequest):
    _require_stripe_key()

    price_id = os.environ.get("STRIPE_PRO_PRICE_ID")
    if not price_id:
        raise HTTPException(status_code=500, detail="STRIPE_PRO_PRICE_ID non configurée")

    supabase = _supabase_service()

    # Trouver ou créer le customer Stripe
    user_row = (
        supabase.table("users")
        .select("stripe_customer_id")
        .eq("id", req.user_id)
        .maybe_single()
        .execute()
    )
    customer_id = (user_row.data or {}).get("stripe_customer_id") if user_row else None

    if not customer_id:
        customer = stripe.Customer.create(
            email=req.email,
            metadata={"supabase_user_id": req.user_id},
        )
        customer_id = customer.id
        supabase.table("users").update({"stripe_customer_id": customer_id}).eq(
            "id", req.user_id
        ).execute()

    try:
        session = stripe.checkout.Session.create(
            mode="subscription",
            customer=customer_id,
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=f"{req.origin}/dashboard?upgraded=1",
            cancel_url=f"{req.origin}/pricing?canceled=1",
            allow_promotion_codes=True,
            metadata={"supabase_user_id": req.user_id},
            subscription_data={"metadata": {"supabase_user_id": req.user_id}},
        )
    except stripe.StripeError as e:
        raise HTTPException(status_code=502, detail=f"Stripe error: {e.user_message or str(e)}")

    if not session.url:
        raise HTTPException(status_code=500, detail="Checkout Session sans URL")

    return CheckoutResponse(url=session.url)


# ---------------------------------------------------------------------------
# /portal — Customer Portal (gestion self-service de l'abonnement)
# ---------------------------------------------------------------------------
class PortalRequest(BaseModel):
    user_id: str
    return_url: str


class PortalResponse(BaseModel):
    url: str


@app.post("/portal", response_model=PortalResponse)
async def portal(req: PortalRequest):
    _require_stripe_key()
    supabase = _supabase_service()

    user_row = (
        supabase.table("users")
        .select("stripe_customer_id")
        .eq("id", req.user_id)
        .maybe_single()
        .execute()
    )
    customer_id = (user_row.data or {}).get("stripe_customer_id") if user_row else None

    if not customer_id:
        raise HTTPException(
            status_code=404, detail="Aucun customer Stripe lié à cet utilisateur"
        )

    try:
        session = stripe.billing_portal.Session.create(
            customer=customer_id,
            return_url=req.return_url,
        )
    except stripe.StripeError as e:
        raise HTTPException(status_code=502, detail=f"Stripe error: {e.user_message or str(e)}")

    return PortalResponse(url=session.url)


# ---------------------------------------------------------------------------
# /webhook — reçoit directement de Stripe
# ---------------------------------------------------------------------------
@app.post("/webhook")
async def webhook(request: Request, stripe_signature: str | None = Header(default=None)):
    _require_stripe_key()

    webhook_secret = os.environ.get("STRIPE_WEBHOOK_SECRET")
    if not webhook_secret:
        raise HTTPException(status_code=500, detail="STRIPE_WEBHOOK_SECRET non configurée")
    if not stripe_signature:
        raise HTTPException(status_code=400, detail="Header stripe-signature manquant")

    raw_body = await request.body()

    try:
        event = stripe.Webhook.construct_event(
            payload=raw_body,
            sig_header=stripe_signature,
            secret=webhook_secret,
        )
    except stripe.SignatureVerificationError as e:
        raise HTTPException(status_code=400, detail=f"Signature invalide: {e}")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Payload invalide: {e}")

    # On convertit immediatement le StripeObject en dict Python pour
    # utiliser .get() sans surprise (voir _to_dict plus haut).
    event_dict = _to_dict(event)
    supabase = _supabase_service()
    event_type = event_dict["type"]
    event_id = event_dict.get("id", "?")
    log.info(f"Webhook recu: type={event_type} id={event_id}")

    try:
        if event_type == "checkout.session.completed":
            session = event_dict["data"]["object"]
            subscription_id = session.get("subscription")
            if subscription_id:
                subscription = stripe.Subscription.retrieve(subscription_id)
                _update_user_from_subscription(supabase, subscription)
            else:
                log.warning("checkout.session.completed sans subscription_id (mode one-time?)")

        elif event_type in (
            "customer.subscription.created",
            "customer.subscription.updated",
            "customer.subscription.deleted",
        ):
            _update_user_from_subscription(supabase, event_dict["data"]["object"])

    except Exception as e:
        log.error(
            f"Erreur pendant handling de {event_type} (id={event_id}): {type(e).__name__}: {e}\n"
            f"{traceback.format_exc()}"
        )
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {str(e)[:500]}")

    return {"received": True, "type": event_type}


# ---------------------------------------------------------------------------
# /health
# ---------------------------------------------------------------------------
@app.get("/health")
async def health():
    return {
        "status": "ok",
        "has_stripe_key": bool(os.environ.get("STRIPE_SECRET_KEY")),
        "has_webhook_secret": bool(os.environ.get("STRIPE_WEBHOOK_SECRET")),
        "has_price_id": bool(os.environ.get("STRIPE_PRO_PRICE_ID")),
        "has_supabase": bool(
            os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
            and os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        ),
    }
