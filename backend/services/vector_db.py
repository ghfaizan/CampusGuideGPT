from pinecone import Pinecone
from config.settings import PINECONE_API_KEY, PINECONE_INDEX, PINECONE_HOST, TOP_K, NAMESPACE, MIN_SCORE

def _hit(vid: str, md, score: float) -> dict:
    # new entries or legacy qa
    return {
        "id":       vid,
        "question": md.get("title") or md.get("question", ""),
        "answer":   md.get("content") or md.get("answer", ""),
        "url":      md.get("url", ""),
        "score":    score,
        "guide":    md.get("guide", ""),
        "next":     list(md.get("next") or []),
    }


class VectorService:
    def __init__(self):
        self.index = Pinecone(api_key=PINECONE_API_KEY).Index(PINECONE_INDEX, host=PINECONE_HOST)

    def search(self, vector: list[float]) -> list[dict]:
        results = self.index.query(
            vector=vector,
            top_k=TOP_K,
            include_metadata=True,
            namespace=NAMESPACE,
        )
        return [_hit(m.id, m.metadata, m.score) for m in results.matches if m.score > MIN_SCORE]

    def fetch(self, ids: list[str]) -> list[dict]:
        if not ids:
            return []
        found = self.index.fetch(ids=ids, namespace=NAMESPACE).vectors
        return [_hit(i, found[i].metadata or {}, 0.0) for i in ids if i in found]
