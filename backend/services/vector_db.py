from pinecone import Pinecone
from config.settings import PINECONE_API_KEY, PINECONE_INDEX, PINECONE_HOST, TOP_K, NAMESPACE, MIN_SCORE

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
        return [
            {
                "question": m.metadata.get("question", ""),
                "answer":   m.metadata.get("answer", ""),
                "score":    m.score,
            }
            for m in results.matches
            if m.score > MIN_SCORE
        ]
