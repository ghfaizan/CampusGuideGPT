import logging
import fcntl
import json
from collections.abc import AsyncIterator
from fastapi import FastAPI, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from pydantic import BaseModel

from config.settings import RATE_LIMIT, DAILY_LIMIT, ALLOWED_ORIGINS, STATS_SECRET
from services.embedding import encode
from services.vector_db import VectorService
from services.llm_service import LLMService
from utils.prompt_builder import build_prompt
from utils.rate_tracker import is_limit_reached, increment, _load
from utils.sanitizer import sanitize
from utils.firebase_auth import verify_token

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="CampusGuideGPT API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

vectors = VectorService()
llm     = LLMService()

USER_DAILY_LIMIT = 20
_user_usage = {}


class QueryRequest(BaseModel):
    question: str


@app.get("/health")
@limiter.limit("30/minute")
async def health(request: Request):
    return {"status": "ok"}


@app.get("/stats")
@limiter.limit("10/minute")
async def stats(request: Request, secret: str = ""):
    if secret != STATS_SECRET:
        return JSONResponse(status_code=403, content={"error": "forbidden"})
    with open("usage_counter.json", "a+") as f:
        fcntl.flock(f, fcntl.LOCK_SH)
        f.seek(0)
        data = _load(f)
        fcntl.flock(f, fcntl.LOCK_UN)
    return {
        "date":           data["date"],
        "requests_today": data["count"],
        "daily_limit":    DAILY_LIMIT,
        "remaining":      max(0, DAILY_LIMIT - data["count"]),
    }


DECLINE = (
    "I'm here to help with questions about Hochschule Harz — admissions, "
    "programs, campus life, accommodation, and similar topics. I can't help "
    "with anything outside that."
)


def _gate(uid: str, raw: str) -> tuple[JSONResponse | None, str]:
    if _user_usage.get(uid, 0) >= USER_DAILY_LIMIT:
        return JSONResponse(
            status_code=429,
            content={"error": f"you've hit your daily limit of {USER_DAILY_LIMIT} questions."}
        ), ""

    is_valid, result = sanitize(raw)
    if not is_valid:
        return JSONResponse(status_code=400, content={"error": result}), ""

    if is_limit_reached(DAILY_LIMIT):
        logger.warning("daily limit reached")
        return JSONResponse(
            status_code=429,
            content={"error": "daily limit reached, come back tomorrow."}
        ), ""

    return None, result


def _count_use(uid: str) -> None:
    increment()
    _user_usage[uid] = _user_usage.get(uid, 0) + 1


@app.post("/ask")
@limiter.limit(RATE_LIMIT)
async def ask(request: Request, body: QueryRequest, user=Depends(verify_token)):
    uid = user["uid"]
    error, question = _gate(uid, body.question)
    if error:
        return error

    try:
        vector = encode(question)
        hits   = vectors.search(vector)

        if not hits:
            logger.info("declined (no knowledge base match): %s", question[:80])
            return {"answer": DECLINE, "sources": []}

        prompt = build_prompt(question, hits)
        answer = llm.complete(prompt)

        if not answer:
            return JSONResponse(status_code=500, content={"error": "no response from llm"})

        _count_use(uid)
        return {"answer": answer, "sources": hits}

    except Exception:
        # don't leak internal detail to the client
        logger.error("error in /ask", exc_info=True)
        return JSONResponse(status_code=500, content={"error": "internal error"})


def _event(obj: dict) -> str:
    return json.dumps(obj) + "\n"


async def _stream_answer(uid: str, question: str, hits: list[dict]) -> AsyncIterator[str]:
    yield _event({"type": "sources", "sources": hits})

    if not hits:
        logger.info("declined (no knowledge base match): %s", question[:80])
        yield _event({"type": "token", "text": DECLINE})
        yield _event({"type": "done"})
        return

    got_text = False
    try:
        async for piece in llm.stream(build_prompt(question, hits)):
            got_text = True
            yield _event({"type": "token", "text": piece})
    except Exception:
        logger.error("error in /ask/stream", exc_info=True)
        yield _event({"type": "error", "message": "something went wrong on our end. try again."})
        return

    if not got_text:
        yield _event({"type": "error", "message": "no response from llm"})
        return

    _count_use(uid)
    yield _event({"type": "done"})


@app.post("/ask/stream")
@limiter.limit(RATE_LIMIT)
async def ask_stream(request: Request, body: QueryRequest, user=Depends(verify_token)):
    uid = user["uid"]
    error, question = _gate(uid, body.question)
    if error:
        return error

    try:
        hits = vectors.search(encode(question))
    except Exception:
        logger.error("error in /ask/stream", exc_info=True)
        return JSONResponse(status_code=500, content={"error": "internal error"})

    return StreamingResponse(
        _stream_answer(uid, question, hits),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-cache"},
    )
