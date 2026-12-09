"""CUSAT Knowledge Nexus API.

Serves three things:
  * /chat  - retrieval augmented answers grounded in the `cusat_knowledge` collection
  * /auth/* - Supabase backed signup/login
  * /health - readiness probe with knowledge base statistics

The server never crashes at import time because of missing configuration: every
external dependency (Supabase, Gemini, the embedding model) is optional and
degrades to a clear HTTP error or an extractive answer instead.
"""

import logging
import os
import time
from typing import List, Optional

import chromadb
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from sentence_transformers import SentenceTransformer

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("cusat.api")

base_dir = os.path.dirname(os.path.abspath(__file__))

# Repo-local, cross-platform caches (no hardcoded D:\ paths).
cache_dir = os.path.join(base_dir, ".cache")
os.makedirs(cache_dir, exist_ok=True)
os.environ.setdefault("SENTENCE_TRANSFORMERS_HOME", os.path.join(cache_dir, "hf_cache"))
os.environ.setdefault("TRANSFORMERS_CACHE", os.path.join(cache_dir, "hf_cache"))
os.environ.setdefault("HF_HOME", os.path.join(cache_dir, "hf_cache"))

KNOWLEDGE_COLLECTION = "cusat_knowledge"
PROFILE_COLLECTION = "user_profiles"
DEFAULT_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash")

app = FastAPI(title="CUSAT Chatbot API")

# allow_credentials=True is incompatible with a wildcard origin, so list the
# development origins explicitly and allow an env override for deployments.
_default_origins = "http://localhost:5173,http://127.0.0.1:5173"
allowed_origins = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", _default_origins).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Request / response models -------------------------------------------------
class ChatRequest(BaseModel):
    message: str


class ChatResponse(BaseModel):
    reply: str


class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    student_id: Optional[str] = None
    dept: Optional[str] = None
    branch: Optional[str] = None
    semester: Optional[int] = None
    clubs: Optional[List[str]] = []
    grad_year: Optional[int] = None
    teacher_id: Optional[str] = None
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    papers: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# --- Embeddings ---------------------------------------------------------------
embedding_model: Optional[SentenceTransformer] = None
try:
    logger.info("Loading local embedding model (all-MiniLM-L6-v2)...")
    embedding_model = SentenceTransformer("all-MiniLM-L6-v2", cache_folder=os.path.join(cache_dir, "hf_cache"))
    logger.info("Embedding model ready.")
except Exception as exc:  # pragma: no cover - depends on local cache/network
    logger.warning("Embedding model unavailable, semantic search disabled: %s", exc)


def get_embedding(text: str):
    if embedding_model is None:
        return None, "Embedding model is not loaded"
    try:
        return embedding_model.encode(text).tolist(), None
    except Exception as exc:
        logger.warning("Embedding error: %s", exc)
        return None, str(exc)


# --- Vector store -------------------------------------------------------------
db_path = os.path.join(base_dir, "chroma_db")
chroma_client = chromadb.PersistentClient(path=db_path)
knowledge_collection = chroma_client.get_or_create_collection(name=KNOWLEDGE_COLLECTION)
# User profiles live in their own collection so PII can never surface in /chat.
profile_collection = chroma_client.get_or_create_collection(name=PROFILE_COLLECTION)
logger.info(
    "ChromaDB ready: %s=%d docs, %s=%d profiles",
    KNOWLEDGE_COLLECTION,
    knowledge_collection.count(),
    PROFILE_COLLECTION,
    profile_collection.count(),
)


# --- Gemini -------------------------------------------------------------------
api_key = os.environ.get("GOOGLE_API_KEY", "").strip()
if api_key in ("", "your_gemini_api_key_here"):
    api_key = ""

genai_client = None
if api_key:
    try:
        from google import genai

        genai_client = genai.Client(api_key=api_key)
        logger.info("Gemini configured with model %s", DEFAULT_MODEL)
    except Exception as exc:  # pragma: no cover - optional dependency
        logger.warning("Gemini client unavailable: %s", exc)
else:
    logger.warning("GOOGLE_API_KEY not set - /chat will answer extractively from ChromaDB.")


# --- Supabase -----------------------------------------------------------------
supabase = None
supabase_url = os.environ.get("SUPABASE_URL", "").strip()
supabase_key = (
    os.environ.get("SUPABASE_KEY") or os.environ.get("SUPABASE_ANON_KEY") or ""
).strip()
if supabase_url and supabase_key:
    try:
        from supabase import create_client

        supabase = create_client(supabase_url, supabase_key)
        logger.info("Supabase client ready (%s)", supabase_url)
    except Exception as exc:  # pragma: no cover - depends on configuration
        logger.warning("Supabase client could not be created: %s", exc)
else:
    logger.warning(
        "SUPABASE_URL/SUPABASE_KEY not set - /auth/* endpoints will return 503."
    )


def require_supabase():
    if supabase is None:
        raise HTTPException(
            status_code=503,
            detail="Supabase is not configured. Set SUPABASE_URL and SUPABASE_KEY in .env.",
        )
    return supabase


# --- Profile indexing ---------------------------------------------------------
def index_user_profile(user_id: str, data: SignupRequest):
    """Store the searchable profile in the dedicated user_profiles collection."""
    try:
        if data.role in ["student", "alumnus"]:
            clubs = data.clubs or []
            profile_text = (
                f"User Profile: {data.name} is a {data.role} in the {data.dept} department, "
                f"branch {data.branch}. Semester: {data.semester}. Graduation Year: {data.grad_year}. "
                f"Clubs: {', '.join(clubs) if clubs else 'None'}. "
                f"LinkedIn: {data.linkedin_url or 'N/A'}. GitHub: {data.github_url or 'N/A'}."
            )
        elif data.role == "teacher":
            profile_text = (
                f"User Profile: {data.name} is a {data.role} in the {data.dept} department. "
                f"Specialization: {data.specialization}. Qualification: {data.qualification}. "
                f"Research: {data.papers or 'N/A'}. LinkedIn: {data.linkedin_url or 'N/A'}. "
                f"GitHub: {data.github_url or 'N/A'}."
            )
        else:
            profile_text = (
                f"User Profile: {data.name} is an {data.role}. "
                f"LinkedIn: {data.linkedin_url or 'N/A'}. GitHub: {data.github_url or 'N/A'}."
            )

        embedding, err = get_embedding(profile_text)
        if embedding is None:
            logger.warning("Skipping profile indexing: %s", err)
            return
        profile_collection.upsert(
            documents=[profile_text],
            embeddings=[embedding],
            metadatas=[{"type": "user_profile", "user_id": user_id, "role": data.role, "name": data.name}],
            ids=[f"user_{user_id}_{data.role}"],
        )
        logger.info("Indexed user profile for %s", data.name)
    except Exception as exc:
        logger.warning("Failed to index user profile: %s", exc)


def _serialize(obj):
    if obj is None:
        return None
    if hasattr(obj, "model_dump"):
        return obj.model_dump()
    return obj


@app.get("/")
async def root():
    return {"message": "CUSAT Chatbot API is running"}


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "knowledge_docs": knowledge_collection.count(),
        "user_profiles": profile_collection.count(),
        "embedding_model": embedding_model is not None,
        "gemini": genai_client is not None,
        "supabase": supabase is not None,
    }


@app.post("/auth/signup")
async def signup(request: SignupRequest):
    from email_validator import EmailNotValidError

    client = require_supabase()
    try:
        # Validate deliverability so obviously fake domains are rejected.
        from email_validator import validate_email

        try:
            validate_email(request.email, check_deliverability=True)
        except EmailNotValidError as exc:
            raise HTTPException(status_code=400, detail=f"Invalid or non-existent email address: {exc}")

        res = client.auth.sign_up(
            {
                "email": request.email,
                "password": request.password,
                "options": {"data": {"full_name": request.name}},
            }
        )
        if not res.user:
            raise HTTPException(status_code=400, detail="Signup failed")

        user_id = res.user.id

        # supabase-py sends PostgREST calls with the anon key, so auth.uid() is null
        # and the "own profile insert" policy rejects the row (error 42501). Write
        # with the new user's own access token, on a client of its own so the shared
        # one keeps its anon identity for other requests.
        token = getattr(getattr(res, "session", None), "access_token", None)
        if not token:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Your Supabase project asks for email confirmation, so the profile "
                    "row cannot be written yet (error 42501). Open Supabase > "
                    "Authentication > Sign In / Providers > Email and turn off "
                    "'Confirm email'. Then delete this account in Authentication > "
                    "Users and sign up again."
                ),
            )

        from supabase import create_client as _create_client

        write_client = _create_client(supabase_url, supabase_key)
        write_client.postgrest.auth(token)

        write_client.table("profile_users").insert(
            {
                "id": user_id,
                "name": request.name,
                "role": request.role,
                "linkedin_url": request.linkedin_url,
                "github_url": request.github_url,
            }
        ).execute()

        if request.role in ["student", "alumnus"]:
            write_client.table("student_details").insert(
                {
                    "id": user_id,
                    "student_id": request.student_id,
                    "department": request.dept,
                    "branch": request.branch,
                    "semester": request.semester,
                    "graduation_year": request.grad_year,
                    "clubs": request.clubs,
                }
            ).execute()
        elif request.role == "teacher":
            write_client.table("teacher_details").insert(
                {
                    "id": user_id,
                    "employee_id": request.teacher_id,
                    "department": request.dept,
                    "specialization": request.specialization,
                    "qualification": request.qualification,
                    "research_papers": request.papers,
                }
            ).execute()

        index_user_profile(user_id, request)
        return {"message": "User registered successfully", "user_id": user_id}

    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("Signup error: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/auth/login")
async def login(request: LoginRequest):
    client = require_supabase()
    try:
        res = client.auth.sign_in_with_password(
            {"email": request.email, "password": request.password}
        )
        return {"session": _serialize(res.session), "user": _serialize(res.user)}
    except Exception as exc:
        logger.info("Login rejected: %s", exc)
        raise HTTPException(status_code=401, detail="Invalid credentials")


def _extractive_reply(passages: List[str]) -> str:
    """Fallback grounded answer: quote the retrieved knowledge rather than invent."""
    if not passages:
        return (
            "I could not find that in the CUSAT knowledge base yet. "
            "Try rephrasing, or check https://cusat.ac.in for the latest official information."
        )
    snippets = "\n\n".join(f"- {text.strip()}" for text in passages[:3])
    return (
        "**From the CUSAT knowledge base** (AI generation is unavailable, so here are "
        "the most relevant passages):\n\n" + snippets
    )


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    user_query = request.message.strip()
    if not user_query:
        raise HTTPException(status_code=400, detail="Message must not be empty")

    total = knowledge_collection.count()
    if total == 0:
        return {
            "reply": (
                "The CUSAT knowledge base is empty. Run `python indexer.py` in "
                "Wiki-Cusat/chatbot/backend to load the seed campus knowledge."
            )
        }

    query_embedding, embed_err = get_embedding(user_query)
    if query_embedding is None:
        logger.warning("Embedding failed: %s", embed_err)
        raise HTTPException(status_code=503, detail="Semantic search is unavailable right now.")

    try:
        results = knowledge_collection.query(
            query_embeddings=[query_embedding], n_results=min(6, total)
        )
    except Exception as exc:
        logger.warning("ChromaDB query failed: %s", exc)
        raise HTTPException(status_code=503, detail="Knowledge base query failed.")

    documents = (results.get("documents") or [[]])[0]
    distances = (results.get("distances") or [[]])[0]
    # MiniLM cosine distances: keep reasonably similar chunks only.
    passages = [
        doc
        for doc, dist in zip(documents, distances or [0] * len(documents))
        if dist is None or dist < 1.2
    ][:4]

    if not passages:
        return {
            "reply": (
                "I don't have that specific information in the CUSAT knowledge base yet. "
                "Please check https://cusat.ac.in for authoritative details."
            )
        }

    context_text = "\n\n---\n\n".join(passages)

    if genai_client is None:
        return {"reply": _extractive_reply(passages)}

    prompt = f"""
You are the 'Ultimate CUSAT Guide', a helpful assistant for Cochin University of Science and Technology (CUSAT).
Use ONLY the context below. Do not invent names, numbers, dates or contacts.

Context:
{context_text}

User Question: {user_query}

Instructions:
1. Answer accurately using only the context.
2. If the answer is not in the context, say you do not have that specific information yet and point to https://cusat.ac.in.
3. Be friendly and readable, using Markdown.
"""

    for attempt in range(3):
        try:
            response = genai_client.models.generate_content(
                model=DEFAULT_MODEL, contents=prompt
            )
            reply = (response.text or "").strip()
            if reply:
                return {"reply": reply}
            break
        except Exception as exc:
            message = str(exc).lower()
            rate_limited = any(token in message for token in ("quota", "429", "resource exhausted"))
            if rate_limited and attempt < 2:
                wait_time = 2 ** (attempt + 1)
                logger.info("Gemini rate limited, retrying in %ss", wait_time)
                time.sleep(wait_time)
                continue
            logger.warning("Generation error: %s", exc)
            break

    return {"reply": _extractive_reply(passages)}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("PORT", "8000")))
