import os
import json
import numpy as np

DB_FILE = "vector_db.json"

class LocalVectorDB:
    def __init__(self, storage_path=DB_FILE):
        self.storage_path = storage_path
        self.db = self._load_db()

    def _load_db(self):
        if os.path.exists(self.storage_path):
            try:
                with open(self.storage_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception as e:
                print(f"Error loading vector DB: {e}")
                return []
        return []

    def _save_db(self):
        try:
            with open(self.storage_path, "w", encoding="utf-8") as f:
                json.dump(self.db, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"Error saving vector DB: {e}")

    def add_document(self, doc_id: str, text: str, embedding: list, metadata: dict):
        # Remove existing if same doc_id
        self.db = [item for item in self.db if item["doc_id"] != doc_id]
        
        self.db.append({
            "doc_id": doc_id,
            "text": text,
            "embedding": embedding,
            "metadata": metadata
        })
        self._save_db()

    def search(self, query_embedding: list, top_k: int = 5):
        if not self.db:
            return []

        query_vec = np.array(query_embedding)
        query_norm = np.linalg.norm(query_vec)
        
        if query_norm == 0:
            return []

        results = []
        for item in self.db:
            item_vec = np.array(item["embedding"])
            item_norm = np.linalg.norm(item_vec)
            
            if item_norm == 0:
                similarity = 0.0
            else:
                similarity = float(np.dot(query_vec, item_vec) / (query_norm * item_norm))
                
            results.append({
                "doc_id": item["doc_id"],
                "text": item["text"],
                "metadata": item["metadata"],
                "score": similarity
            })

        # Sort by similarity score descending
        results.sort(key=lambda x: x["score"], reverse=True)
        return results[:top_k]
