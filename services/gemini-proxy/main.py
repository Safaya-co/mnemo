"""
Service proxy Gemini — utilise le SDK officiel google-genai
avec structured output (response_schema) pour garantir le format exact.
"""

import os
import json
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from google import genai
from google.genai import types

# Charger les env vars depuis .env à la racine du monorepo
_env = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(_env)

app = FastAPI(title="Mnemo Gemini Proxy")


class GenerateRequest(BaseModel):
    content: str
    model: str = "gemini-3-flash-preview"
    system_prompt: str = ""
    temperature: float = 0.3
    card_count: int | None = None


class Card(BaseModel):
    type: str
    front: str
    back: str
    source_text: str | None = None


class GenerateResponse(BaseModel):
    cards: list[Card]
    model: str


# Schéma JSON imposé à Gemini via structured output
CARD_SCHEMA = types.Schema(
    type=types.Type.OBJECT,
    properties={
        "cards": types.Schema(
            type=types.Type.ARRAY,
            items=types.Schema(
                type=types.Type.OBJECT,
                properties={
                    "type": types.Schema(
                        type=types.Type.STRING,
                        enum=["basic", "cloze"],
                    ),
                    "front": types.Schema(type=types.Type.STRING),
                    "back": types.Schema(type=types.Type.STRING),
                    "source_text": types.Schema(type=types.Type.STRING),
                },
                required=["type", "front", "back", "source_text"],
            ),
        ),
    },
    required=["cards"],
)


@app.post("/generate", response_model=GenerateResponse)
async def generate(req: GenerateRequest):
    if not os.environ.get("GEMINI_API_KEY"):
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY non configurée")

    client = genai.Client()

    user_prompt = (
        f"Génère exactement {req.card_count} flashcards à partir du texte suivant :\n\n{req.content}"
        if req.card_count
        else f"Génère des flashcards à partir du texte suivant :\n\n{req.content}"
    )

    try:
        response = client.models.generate_content(
            model=req.model,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=req.system_prompt or None,
                temperature=req.temperature,
                response_mime_type="application/json",
                response_schema=CARD_SCHEMA,
            ),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Erreur Gemini : {e}")

    text = response.text or ""

    try:
        parsed = json.loads(text)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=502,
            detail=f"Réponse Gemini non-JSON : {text[:500]}",
        )

    raw_cards = parsed.get("cards", []) if isinstance(parsed, dict) else parsed
    if not isinstance(raw_cards, list) or len(raw_cards) == 0:
        raise HTTPException(
            status_code=502,
            detail=f"Aucune carte dans la réponse. Brut : {text[:500]}",
        )

    cards = [
        Card(
            type=c["type"],
            front=str(c["front"]).strip(),
            back=str(c["back"]).strip(),
            source_text=str(c.get("source_text")).strip() if c.get("source_text") else None,
        )
        for c in raw_cards
        if isinstance(c, dict) and c.get("front") and c.get("back") and c.get("type") in ("basic", "cloze")
    ]

    if not cards:
        raise HTTPException(
            status_code=502,
            detail=f"Aucune carte valide. Brut : {text[:500]}",
        )

    return GenerateResponse(cards=cards, model=req.model)


class ExplainRequest(BaseModel):
    prompt: str
    model: str = "gemini-3-flash-preview"
    system_prompt: str = ""
    temperature: float = 0.4
    max_output_tokens: int = 2048


class ExplainResponse(BaseModel):
    explanation: str
    model: str


@app.post("/explain", response_model=ExplainResponse)
async def explain(req: ExplainRequest):
    """Génère une explication courte (texte libre, pas de JSON)."""
    if not os.environ.get("GEMINI_API_KEY"):
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY non configurée")

    client = genai.Client()

    try:
        response = client.models.generate_content(
            model=req.model,
            contents=req.prompt,
            config=types.GenerateContentConfig(
                system_instruction=req.system_prompt or None,
                temperature=req.temperature,
                max_output_tokens=req.max_output_tokens,
                # Désactive le thinking pour éviter de consommer le quota de tokens
                # avec de la réflexion interne — on veut une réponse directe.
                thinking_config=types.ThinkingConfig(thinking_budget=0),
            ),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Erreur Gemini : {e}")

    text = (response.text or "").strip()

    if not text:
        finish_reason = None
        try:
            finish_reason = response.candidates[0].finish_reason
        except Exception:
            pass
        raise HTTPException(
            status_code=502,
            detail=f"Réponse Gemini vide (finish_reason={finish_reason})",
        )

    return ExplainResponse(explanation=text, model=req.model)


@app.get("/health")
async def health():
    return {"status": "ok", "has_key": bool(os.environ.get("GEMINI_API_KEY"))}
