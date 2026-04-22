"""
Service proxy Stripe — gère la logique de paiement (Checkout, Customer Portal,
webhooks) et persiste l'état d'abonnement dans Supabase via service_role.

Endpoints consommés par apps/web Next.js (checkout + portal) et directement
par Stripe (webhooks — configurer l'URL du webhook vers ce service).
"""

import os
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Header, Request
from pydantic import BaseModel

import stripe
from supabase import Client, create_client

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


def _update_user_from_subscription(supabase: Client, subscription: dict) -> None:
    """
    Synchronise `public.users` depuis un objet Subscription Stripe.
    Mapping status → plan : active|trialing → 'pro', sinon 'free'.
    """
    metadata = subscription.get("metadata") or {}
    supabase_user_id = metadata.get("supabase_user_id")

    customer = subscription["customer"]
    customer_id = customer if isinstance(customer, str) else customer["id"]

    status = subscription["status"]
    is_active = status in ("active", "trialing")

    period_end: str | None = None
    items_data = subscription.get("items", {}).get("data") or []
    if items_data:
        ts = items_data[0].get("current_period_end")
        if ts:
            period_end = datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()

    update = {
        "stripe_subscription_id": subscription["id"],
        "subscription_status": status,
        "subscription_plan": "pro" if is_active else "free",
        "current_period_end": period_end,
    }

    query = supabase.table("users").update(update)
    if supabase_user_id:
        query.eq("id", supabase_user_id).execute()
    else:
        query.eq("stripe_customer_id", customer_id).execute()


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

    supabase = _supabase_service()
    event_type = event["type"]

    if event_type == "checkout.session.completed":
        session = event["data"]["object"]
        subscription_id = session.get("subscription")
        if subscription_id:
            subscription = stripe.Subscription.retrieve(subscription_id)
            _update_user_from_subscription(supabase, subscription)

    elif event_type in (
        "customer.subscription.created",
        "customer.subscription.updated",
        "customer.subscription.deleted",
    ):
        _update_user_from_subscription(supabase, event["data"]["object"])

    # Les autres events sont ignorés silencieusement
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
