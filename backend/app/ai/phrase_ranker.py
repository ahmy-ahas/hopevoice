"""Dataset-driven ranking. This is lexical matching + usage statistics, NOT a generative or learned language model."""
import math
import re
import unicodedata
from dataclasses import dataclass

_PUNCT = re.compile(r"[\.\,\!\?\;\:\u06D4\u060C\u061F\"'()\[\]]+")
_URDU_MARKS = re.compile(r"[\u064B-\u065F\u0670\u200c\u200d]")
_MAP = str.maketrans({"ي": "ی", "ك": "ک", "ۃ": "ہ", "ې": "ی"})


def normalize(text: str) -> str:
    t = unicodedata.normalize("NFKC", text or "").translate(_MAP)
    t = _URDU_MARKS.sub("", t).lower()
    t = _PUNCT.sub(" ", t)
    return " ".join(t.split())


def display(text: str) -> str:
    return text.strip().rstrip(".!?۔؟ ").strip()


@dataclass
class Candidate:
    text: str
    usage: int = 0          # how often THIS patient used it (phrase use / sent messages)
    source: str = "dataset"  # phrase | dataset | history


def score(cand_norm: str, inp: str, usage: int) -> float | None:
    """Return None when the candidate is not relevant to the typed input."""
    boost = min(30.0, 6.0 * math.log1p(usage))
    if not inp:
        return boost
    if cand_norm == inp:
        return None  # already complete
    if cand_norm.startswith(inp):
        return 100.0 + 10.0 * len(inp) / len(cand_norm) + boost
    ctoks, itoks = cand_norm.split(), inp.split()
    done, last = itoks[:-1], itoks[-1]
    if inp.endswith(" "):
        done, last = itoks, ""
    if all(t in ctoks for t in done) and (not last or any(c.startswith(last) for c in ctoks)):
        return (60.0 if done or last else 0.0) + boost
    return None


def rank(candidates: list[Candidate], text: str, limit: int) -> list[str]:
    inp = normalize(text)
    if text.endswith(" ") and inp:
        inp += " "
    best: dict[str, tuple[float, str]] = {}
    for c in candidates:
        n = normalize(c.text)
        if not n:
            continue
        s = score(n, inp, c.usage)
        if s is None:
            continue
        s += {"history": 4.0, "phrase": 2.0}.get(c.source, 0.0)
        if n not in best or s > best[n][0]:
            best[n] = (s, display(c.text))
    return [d for _, d in sorted(best.values(), key=lambda x: (-x[0], len(x[1])))[:limit]]
