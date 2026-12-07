import asyncio
import json
import logging
from collections.abc import AsyncIterator

import httpx
from config.settings import GROQ_API_KEY, GROQ_URL, GROQ_MODEL, MAX_TOKENS, LLM_SLOTS

logger = logging.getLogger(__name__)

BUSY_STATUSES = {429, 498, 503}
MAX_RETRIES = 2
MAX_WAIT = 6.0
QUEUE_WAIT = 20.0


class LLMBusy(Exception):
    pass


def _retry_after(r: httpx.Response, attempt: int) -> float:
    try:
        return float(r.headers.get("retry-after", ""))
    except ValueError:
        return 1.0 + attempt


class LLMService:
    def __init__(self):
        self.headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json",
        }
        self._slots = asyncio.Semaphore(LLM_SLOTS)

    async def stream(self, messages: list[dict]) -> AsyncIterator[str]:
        payload = {
            "model": GROQ_MODEL,
            "messages": messages,
            "max_tokens": MAX_TOKENS,
            "temperature": 0.2,
            "stream": True,
        }
        try:
            await asyncio.wait_for(self._slots.acquire(), timeout=QUEUE_WAIT)
        except TimeoutError:
            logger.warning("llm queue full, gave up after %.0fs", QUEUE_WAIT)
            raise LLMBusy()

        try:
            async with httpx.AsyncClient(timeout=60) as client:
                for attempt in range(MAX_RETRIES + 1):
                    async with client.stream("POST", GROQ_URL, headers=self.headers, json=payload) as r:
                        if r.status_code in BUSY_STATUSES:
                            wait = _retry_after(r, attempt)
                            if attempt == MAX_RETRIES or wait > MAX_WAIT:
                                logger.warning("groq busy (%d), giving up after %d tries", r.status_code, attempt + 1)
                                raise LLMBusy()
                            logger.info("groq busy (%d), retrying in %.1fs", r.status_code, wait)
                            await asyncio.sleep(wait)
                            continue

                        r.raise_for_status()
                        async for line in r.aiter_lines():
                            if not line.startswith("data: "):
                                continue
                            data = line.removeprefix("data: ")
                            if data == "[DONE]":
                                return
                            choices = json.loads(data).get("choices") or []
                            # usage-only chunk
                            if not choices:
                                continue
                            piece = choices[0].get("delta", {}).get("content")
                            if piece:
                                yield piece
                        return
        finally:
            self._slots.release()
