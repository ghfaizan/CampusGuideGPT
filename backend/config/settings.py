import os
import logging
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


def _int(name: str, default: int) -> int:
    return int(os.getenv(name, str(default)))


def _float(name: str, default: float) -> float:
    return float(os.getenv(name, str(default)))


PINECONE_API_KEY = os.getenv("PINECONE_API_KEY", "")
PINECONE_INDEX   = os.getenv("PINECONE_INDEX", "")
PINECONE_HOST    = os.getenv("PINECONE_HOST", "")
NAMESPACE        = os.getenv("PINECONE_NAMESPACE", "ns1")
TOP_K            = _int("TOP_K", 3)
MIN_SCORE        = _float("MIN_SCORE", 0.45)

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_URL     = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL   = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
MAX_TOKENS   = _int("MAX_TOKENS", 2048)
TEMPERATURE  = _float("TEMPERATURE", 0.2)
LLM_SLOTS    = _int("LLM_SLOTS", 10)
QUEUE_WAIT   = _float("QUEUE_WAIT", 20.0)

# baked into image
EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

RATE_LIMIT        = os.getenv("RATE_LIMIT", "60/minute")
HEALTH_RATE_LIMIT = os.getenv("HEALTH_RATE_LIMIT", "30/minute")
STATS_RATE_LIMIT  = os.getenv("STATS_RATE_LIMIT", "10/minute")
DAILY_LIMIT       = _int("DAILY_LIMIT", 100)
USER_DAILY_LIMIT  = _int("USER_DAILY_LIMIT", 20)
MAX_QUESTION_LEN  = _int("MAX_QUESTION_LEN", 500)

CACHE_TTL  = _int("CACHE_TTL", 3600)
CACHE_SIZE = _int("CACHE_SIZE", 200)

IO_THREADS   = _int("IO_THREADS", 32)
STATS_SECRET = os.getenv("STATS_SECRET", "")
CONTACT_EMAIL = os.getenv("CONTACT_EMAIL", "")

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

if not all([PINECONE_API_KEY, PINECONE_INDEX, PINECONE_HOST, GROQ_API_KEY]):
    logger.warning("missing env vars — check your .env file")
