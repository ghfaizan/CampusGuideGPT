import asyncio
import hmac
import logging
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
import json
import re
from collections.abc import AsyncIterator
from typing import Literal
from fastapi import FastAPI, Request, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from pydantic import BaseModel, Field

from config.settings import (
    RATE_LIMIT, HEALTH_RATE_LIMIT, STATS_RATE_LIMIT, DAILY_LIMIT, USER_DAILY_LIMIT,
    ALLOWED_ORIGINS, STATS_SECRET, IO_THREADS, CACHE_TTL, CACHE_SIZE, TOP_K,
)
from services.embedding import encode
from services.vector_db import VectorService
from services.llm_service import LLMService, LLMBusy
from services.answer_cache import AnswerCache
from services import usage
from utils.prompt_builder import build_messages
from utils.sanitizer import sanitize, has_injection
from utils.firebase_auth import verify_token

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

def _rate_key(request: Request) -> str:
    # proxy ip is shared
    uid = getattr(request.state, "uid", None)
    return f"uid:{uid}" if uid else get_remote_address(request)


limiter = Limiter(key_func=_rate_key)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # io waits, not cpu
    asyncio.get_running_loop().set_default_executor(ThreadPoolExecutor(max_workers=IO_THREADS))
    yield
    await llm.aclose()


app = FastAPI(title="CampusGuideGPT API", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)

vectors = VectorService()
llm     = LLMService()
answers = AnswerCache(ttl_seconds=CACHE_TTL, max_items=CACHE_SIZE)


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class QueryRequest(BaseModel):
    question: str = Field(max_length=4000)
    history: list[Turn] = Field(default_factory=list, max_length=6)


BOT_HEAD = 400
BOT_TAIL = 200


def _shorten(text: str) -> str:
    # facts come from context
    if len(text) <= BOT_HEAD + BOT_TAIL:
        return text
    return f"{text[:BOT_HEAD]}\n...\n{text[-BOT_TAIL:]}"


def _clean_history(history: list[Turn]) -> list[dict]:
    # drop injected turns
    return [
        {"role": t.role, "content": _shorten(t.content) if t.role == "assistant" else t.content}
        for t in history
        if t.content.strip() and not has_injection(t.content)
    ]


MAX_LINKED = 3
PRIVATE_FIELDS = ("guide", "next", "linked", "summary", "lead")


def _retrieve(question: str, text: str) -> list[dict]:
    hits = vectors.search(encode(text))
    # latest message picks the guide
    own = vectors.search(encode(question)) if text != question else hits
    lead = own[0] if own else (hits[0] if hits else None)
    if lead:
        others = [h for h in hits if h["id"] != lead["id"]]
        hits = [{**lead, "lead": True}, *others[: TOP_K - 1]]
    seen = {h["id"] for h in hits}
    wanted = [i for h in hits for i in h["next"] if i not in seen]
    linked = vectors.fetch(list(dict.fromkeys(wanted))[:MAX_LINKED])
    return hits + [{**h, "linked": True} for h in linked]


def _public(hits: list[dict]) -> list[dict]:
    # guide notes stay server side
    return [
        {k: v for k, v in h.items() if k not in PRIVATE_FIELDS}
        for h in hits
        if not h.get("linked")
    ]


def _follow_up(answer: str) -> str:
    # choices already echoed
    text = re.sub(r"```.*?```", "", answer, flags=re.S)
    asked = [line.strip(" *#>-") for line in text.splitlines() if line.strip().endswith("?")]
    return asked[-1][:200] if asked else ""


def _search_text(question: str, history: list[dict]) -> str:
    asked = question.strip().lower()
    # skip retried question
    last_user = next(
        (t["content"] for t in reversed(history) if t["role"] == "user" and t["content"].strip().lower() != asked),
        "",
    )
    last_bot = next((t["content"] for t in reversed(history) if t["role"] == "assistant"), "")
    return "\n".join(p for p in (last_user, _follow_up(last_bot), question) if p)


@app.get("/health")
@limiter.limit(HEALTH_RATE_LIMIT)
async def health(request: Request):
    return {"status": "ok"}


@app.get("/stats")
@limiter.limit(STATS_RATE_LIMIT)
async def stats(request: Request, secret: str = Header("", alias="X-Stats-Secret")):
    # empty secret = locked
    if not STATS_SECRET or not hmac.compare_digest(secret.encode(), STATS_SECRET.encode()):
        return JSONResponse(status_code=403, content={"error": "forbidden"})
    total = await asyncio.to_thread(usage.total_today)
    return {
        "date":           usage.today(),
        "requests_today": total,
        "daily_limit":    DAILY_LIMIT,
        "remaining":      max(0, DAILY_LIMIT - total),
    }


BUSY = "Lots of students are asking right now. Please try again in a few seconds."

DECLINE = (
    "I'm here to help with questions about Hochschule Harz — admissions, "
    "programs, campus life, accommodation, and similar topics. I can't help "
    "with anything outside that."
)


async def _gate(uid: str, raw: str) -> tuple[JSONResponse | None, str]:
    is_valid, result = sanitize(raw)
    if not is_valid:
        return JSONResponse(status_code=400, content={"error": result}), ""

    total, mine = await asyncio.to_thread(usage.counts, uid)
    if mine >= USER_DAILY_LIMIT:
        return JSONResponse(
            status_code=429,
            content={"error": f"you've hit your daily limit of {USER_DAILY_LIMIT} questions."}
        ), ""

    if total >= DAILY_LIMIT:
        logger.warning("daily limit reached")
        return JSONResponse(
            status_code=429,
            content={"error": "daily limit reached, come back tomorrow."}
        ), ""

    return None, result


async def _count_use(uid: str) -> None:
    await asyncio.to_thread(usage.record, uid)


def _event(obj: dict) -> str:
    return json.dumps(obj) + "\n"


async def _stream_answer(
    uid: str, question: str, hits: list[dict], history: list[dict]
) -> AsyncIterator[str]:
    yield _event({"type": "sources", "sources": _public(hits)})

    if not hits:
        logger.info("declined (no knowledge base match): %s", question[:80])
        yield _event({"type": "token", "text": DECLINE})
        yield _event({"type": "done"})
        return

    parts: list[str] = []
    try:
        async for piece in llm.stream(build_messages(question, hits, history)):
            parts.append(piece)
            yield _event({"type": "token", "text": piece})
    except LLMBusy:
        yield _event({"type": "error", "message": BUSY, "code": "busy"})
        return
    except Exception:
        logger.error("error in /ask/stream", exc_info=True)
        yield _event({"type": "error", "message": "something went wrong on our end. try again."})
        return

    if not parts:
        yield _event({"type": "error", "message": "no response from llm"})
        return

    if not history:
        answers.put(question, "".join(parts), _public(hits))
    await _count_use(uid)
    yield _event({"type": "done"})


async def _stream_cached(uid: str, answer: str, sources: list[dict]) -> AsyncIterator[str]:
    yield _event({"type": "sources", "sources": sources})
    yield _event({"type": "token", "text": answer})
    await _count_use(uid)
    yield _event({"type": "done"})


def _ndjson(events: AsyncIterator[str]) -> StreamingResponse:
    return StreamingResponse(
        events,
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-cache"},
    )


@app.post("/ask/stream")
@limiter.limit(RATE_LIMIT)
async def ask_stream(request: Request, body: QueryRequest, user=Depends(verify_token)):
    uid = user["uid"]
    error, question = await _gate(uid, body.question)
    if error:
        return error

    history = _clean_history(body.history)
    if not history:
        cached = answers.get(question)
        if cached:
            return _ndjson(_stream_cached(uid, *cached))

    try:
        hits = await asyncio.to_thread(_retrieve, question, _search_text(question, history))
    except Exception:
        logger.error("error in /ask/stream", exc_info=True)
        return JSONResponse(status_code=500, content={"error": "something went wrong on our end. try again."})

    return _ndjson(_stream_answer(uid, question, hits, history))
