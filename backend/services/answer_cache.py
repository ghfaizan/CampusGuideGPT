import re
import time
from collections import OrderedDict


def cache_key(question: str) -> str:
    return re.sub(r"\s+", " ", question.lower()).strip(" ?!.")


class AnswerCache:
    def __init__(self, ttl_seconds: float, max_items: int):
        self.ttl = ttl_seconds
        self.max_items = max_items
        self._items: OrderedDict[str, tuple[float, str, list[dict]]] = OrderedDict()

    def get(self, question: str) -> tuple[str, list[dict]] | None:
        key = cache_key(question)
        item = self._items.get(key)
        if item is None:
            return None
        stored_at, answer, sources = item
        if time.monotonic() - stored_at > self.ttl:
            del self._items[key]
            return None
        self._items.move_to_end(key)
        return answer, sources

    def put(self, question: str, answer: str, sources: list[dict]) -> None:
        key = cache_key(question)
        self._items[key] = (time.monotonic(), answer, sources)
        self._items.move_to_end(key)
        # drop oldest
        while len(self._items) > self.max_items:
            self._items.popitem(last=False)
