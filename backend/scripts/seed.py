"""Create indexes and insert default phrases. Safe to run repeatedly.  Usage: python scripts/seed.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.core.database import get_db, init_indexes  # noqa: E402
from app.services.phrase_service import seed_defaults  # noqa: E402

if __name__ == "__main__":
    db = get_db()
    init_indexes(db)
    print(f"Indexes ready. Added {seed_defaults(db)} new default phrases.")
