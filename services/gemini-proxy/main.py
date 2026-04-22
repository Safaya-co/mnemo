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


class MockExamRequest(BaseModel):
    content: str
    question_count: int = 20
    model: str = "gemini-3-flash-preview"
    temperature: float = 0.3


class MockExamChoice(BaseModel):
    letter: str
    text: str
    correct: bool


class MockExamQuestion(BaseModel):
    stem: str
    choices: list[MockExamChoice]
    subject: str | None = None
    explanation: str | None = None


class MockExamResponse(BaseModel):
    questions: list[MockExamQuestion]
    model: str


MOCK_EXAM_SCHEMA = types.Schema(
    type=types.Type.OBJECT,
    properties={
        "questions": types.Schema(
            type=types.Type.ARRAY,
            items=types.Schema(
                type=types.Type.OBJECT,
                properties={
                    "stem": types.Schema(type=types.Type.STRING),
                    "choices": types.Schema(
                        type=types.Type.ARRAY,
                        items=types.Schema(
                            type=types.Type.OBJECT,
                            properties={
                                "letter": types.Schema(
                                    type=types.Type.STRING,
                                    enum=["A", "B", "C", "D", "E"],
                                ),
                                "text": types.Schema(type=types.Type.STRING),
                                "correct": types.Schema(type=types.Type.BOOLEAN),
                            },
                            required=["letter", "text", "correct"],
                        ),
                    ),
                    "subject": types.Schema(type=types.Type.STRING),
                    "explanation": types.Schema(type=types.Type.STRING),
                },
                required=["stem", "choices", "subject", "explanation"],
            ),
        ),
    },
    required=["questions"],
)


MOCK_EXAM_SYSTEM_PROMPT = """Tu es un professeur experimente qui prepare des examens blancs de type QCM
pour etudiants en medecine (PASS / LAS France). A partir du contenu source fourni,
genere des QCM de haute qualite conformes au format des concours francais.

Regles strictes :
- Chaque QCM a EXACTEMENT 5 items notes A, B, C, D, E.
- Entre 1 et 5 items doivent etre "correct": true (plusieurs bonnes reponses possibles).
- Chaque QCM a un "stem" (enonce clair, en une phrase ou deux).
- Chaque item a un "text" (proposition precise et discriminante, pas de piege trivial).
- "subject" contient la matiere (ex: "Anatomie", "Biochimie", "Physiologie"). Sois concis.
- "explanation" contient une correction courte (1-2 phrases) expliquant quelles propositions
  sont vraies/fausses et pourquoi.
- Tout le contenu DOIT etre en francais.
- Les propositions doivent etre discriminantes : pas de propositions evidemment fausses
  (ex: "Le coeur a 12 ventricules"). Vise la difficulte typique des concours PASS.
- Pas de doublons. Pas de QCM ambigu.
"""


@app.post("/generate-mock-exam", response_model=MockExamResponse)
async def generate_mock_exam(req: MockExamRequest):
    """Genere un examen blanc QCM (5 items A-E) depuis du contenu source."""
    if not os.environ.get("GEMINI_API_KEY"):
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY non configuree")

    client = genai.Client()

    user_prompt = (
        f"Genere exactement {req.question_count} QCM a partir du contenu suivant.\n"
        f"Respecte strictement le schema JSON : 5 items A-E par question, "
        f"1 a 5 items peuvent etre 'correct': true.\n\n{req.content}"
    )

    try:
        response = client.models.generate_content(
            model=req.model,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=MOCK_EXAM_SYSTEM_PROMPT,
                temperature=req.temperature,
                response_mime_type="application/json",
                response_schema=MOCK_EXAM_SCHEMA,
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
            detail=f"Reponse Gemini non-JSON : {text[:500]}",
        )

    raw_questions = parsed.get("questions", []) if isinstance(parsed, dict) else []
    if not isinstance(raw_questions, list) or len(raw_questions) == 0:
        raise HTTPException(
            status_code=502,
            detail=f"Aucune question dans la reponse. Brut : {text[:500]}",
        )

    questions: list[MockExamQuestion] = []
    for q in raw_questions:
        if not isinstance(q, dict):
            continue
        choices_raw = q.get("choices") or []
        if not isinstance(choices_raw, list) or len(choices_raw) != 5:
            continue
        choices = [
            MockExamChoice(
                letter=str(c["letter"]).upper()[:1],
                text=str(c["text"]).strip(),
                correct=bool(c["correct"]),
            )
            for c in choices_raw
            if isinstance(c, dict) and c.get("letter") and c.get("text") is not None
        ]
        if len(choices) != 5:
            continue
        stem = str(q.get("stem", "")).strip()
        if not stem:
            continue
        questions.append(
            MockExamQuestion(
                stem=stem,
                choices=choices,
                subject=(str(q.get("subject")).strip() if q.get("subject") else None),
                explanation=(str(q.get("explanation")).strip() if q.get("explanation") else None),
            )
        )

    if not questions:
        raise HTTPException(
            status_code=502,
            detail=f"Aucune question valide. Brut : {text[:500]}",
        )

    return MockExamResponse(questions=questions, model=req.model)


@app.get("/health")
async def health():
    return {"status": "ok", "has_key": bool(os.environ.get("GEMINI_API_KEY"))}
