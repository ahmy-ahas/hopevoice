from app.utils.time import utcnow

COLLECTION = "users"


def new_user(full_name, email, password_hash, role, preferred_language):
    now = utcnow()
    return {"full_name": full_name, "email": email, "password_hash": password_hash, "role": role,
            "preferred_language": preferred_language, "is_active": True, "created_at": now, "updated_at": now}
