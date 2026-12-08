import os
import logging
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

PINECONE_API_KEY = os.getenv("PINECONE_API_KEY", "")
PINECONE_INDEX   = os.getenv("PINECONE_INDEX", "")
PINECONE_HOST    = os.getenv("PINECONE_HOST", "")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_URL     = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL   = "openai/gpt-oss-120b"

EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
TOP_K       = 3
NAMESPACE   = "ns1"
MAX_TOKENS  = 2048

RATE_LIMIT   = os.getenv("RATE_LIMIT", "60/minute")
IO_THREADS   = int(os.getenv("IO_THREADS", "32"))
LLM_SLOTS    = int(os.getenv("LLM_SLOTS", "10"))
DAILY_LIMIT  = int(os.getenv("DAILY_LIMIT", "100"))
USER_DAILY_LIMIT = int(os.getenv("USER_DAILY_LIMIT", "20"))
STATS_SECRET = os.getenv("STATS_SECRET", "")

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

if not all([PINECONE_API_KEY, PINECONE_INDEX, PINECONE_HOST, GROQ_API_KEY]):
    logger.warning("missing env vars — check your .env file")