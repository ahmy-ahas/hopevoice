import json
from abc import ABC, abstractmethod
from functools import lru_cache
from pathlib import Path

from app.ai.phrase_ranker import Candidate, rank

DATA = Path(__file__).parent / "data" / "sentences.json"


class BasePredictor(ABC):
    """Plug-in point: implement this with a local pretrained NLP model later and register it in prediction_service."""
    name = "base"

    @abstractmethod
    def suggest(self, text: str, language: str, candidates: list[Candidate], limit: int) -> list[str]: ...


class DatasetSentencePredictor(BasePredictor):
    """Prefix / word matching over phrase + sentence datasets and the patient's own history, ranked by usage."""
    name = "dataset"

    def suggest(self, text, language, candidates, limit):
        return rank(candidates, text, limit)


@lru_cache(maxsize=1)
def dataset_sentences() -> list[dict]:
    return json.loads(DATA.read_text(encoding="utf-8"))
