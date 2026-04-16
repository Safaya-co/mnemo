"""
Service proxy Gemini — utilise le SDK officiel google-genai
pour contourner le bug d'auth des clés AQ. (avril 2026).
"""

import os
import json
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from google import genai

app = FastAPI(title="Mnemo Gemini Proxy")

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")


class GenerateRequest(BaseModel):
    content: str
    model: str = "gemini-2.0-flash"
    system_prompt: str = ""
    temperature: float = 0.3
    card_count: int | None = None


class Card(BaseModel):
    type: str
    front: str
    back: str


class GenerateResponse(BaseModel):
    cards: list[Card]
    model: str


@app.post("/generate", response_model=GenerateResponse)
async def generate(req: GenerateRequest):
    api_key = GEMINI_API_KEY
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY non configurée")

    client = genai.Client(api_key=api_key)

    user_prompt = (
        f"Génère exactement {req.card_count} flashcards à partir du texte suivant :\n\n{req.content}"
        if req.card_count
        else f"Génère des flashcards à partir du texte suivant :\n\n{req.content}"
    )

    contents = user_prompt

    try:
        response = client.models.generate_content(
            model=req.model,
            contents=contents,
            config={
                "system_instruction": req.system_prompt or None,
                "temperature": req.temperature,
                "response_mime_type": "application/json",
            },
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

    raw_cards = parsed.get("cards", [])
    if not isinstance(raw_cards, list) or len(raw_cards) == 0:
        raise HTTPException(
            status_code=502,
            detail="Aucune carte valide dans la réponse Gemini",
        )

    cards = []
    for c in raw_cards:
        if (
            isinstance(c, dict)
            and c.get("front")
            and c.get("back")
            and c.get("type") in ("basic", "cloze")
        ):
            cards.append(
                Card(
                    type=c["type"],
                    front=str(c["front"]).strip(),
                    back=str(c["back"]).strip(),
                )
            )

    if not cards:
        raise HTTPException(
            status_code=502,
            detail="Aucune carte valide générée par Gemini",
        )

    return GenerateResponse(cards=cards, model=req.model)


@app.get("/health")
async def health():
    return {"status": "ok", "has_key": bool(GEMINI_API_KEY)}
