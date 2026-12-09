from pinecone import Pinecone
from config.settings import PINECONE_API_KEY, PINECONE_INDEX, PINECONE_HOST, TOP_K, NAMESPACE, MIN_SCORE

def _hit(vid: str, md, score: float) -> dict:
    # new entries or legacy qa
    return {
        "id":       vid,
        "question": md.get("title") or md.get("question", ""),
        "answer":   md.get("content") or md.get("answer", ""),
        "summary":  md.get("summary", ""),
        "url":      md.get("url", ""),
        "score":    score,
        "guide":    md.get("guide", ""),
        "next":     list(md.get("next") or []),
    }


class VectorService:
    def __init__(self):
        self.index = Pinecone(api_key=PINECONE_API_KEY).Index(PINECONE_INDEX, host=PINECONE_HOST)

    def search(self, vector: list[float]) -> list[dict]:
        # extra room for question vectors
        results = self.index.query(
            vector=vector,
            top_k=TOP_K * 3,
            include_metadata=True,
            namespace=NAMESPACE,
        )
        best: dict[str, dict] = {}
        for m in results.matches:
            entry_id = m.id.split("#")[0]
            if m.score > MIN_SCORE and entry_id not in best:
                best[entry_id] = _hit(entry_id, m.metadata, m.score)
        return list(best.values())[:TOP_K]

    def fetch(self, ids: list[str]) -> list[dict]:
        if not ids:
            return []
        found = self.index.fetch(ids=ids, namespace=NAMESPACE).vectors
        return [_hit(i, found[i].metadata or {}, 0.0) for i in ids if i in found]
