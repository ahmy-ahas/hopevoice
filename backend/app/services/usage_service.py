"""Usage statistics. Every number is computed from the stored records of the patient(s) the user may access."""
from collections import Counter
from datetime import datetime, timedelta, timezone

from bson import ObjectId

from app.services.access import own_patient, patient_names, patient_scope
from app.utils.serializers import iso, serialize
from app.utils.time import as_utc, utcnow

CAP = 20000  # safety cap on documents read per collection


def _window(days: int, tz_offset: int):
    """Start of the first local day in the window (as UTC), now, and the first/last local dates."""
    off = timedelta(minutes=tz_offset)
    now = utcnow()
    last = (now + off).date()
    first = last - timedelta(days=days - 1)
    start = datetime(first.year, first.month, first.day, tzinfo=timezone.utc) - off
    return start, now, first, last


def _avg(values):
    return round(sum(values) / len(values), 1) if values else None


def summary(db, user, patient_id, days: int, tz_offset: int) -> dict:
    ids = patient_scope(db, user, patient_id)
    start, now, _, _ = _window(days, tz_offset)
    scope_q = {"patient_id": {"$in": ids}}
    period_q = {**scope_q, "created_at": {"$gte": start}}
    is_patient = user["role"] == "patient"

    msgs = list(db.messages.find(period_q, {"patient_id": 1, "source": 1, "language": 1, "message_text": 1}).limit(CAP))
    alerts = list(db.alerts.find(period_q, {"patient_id": 1, "status": 1, "created_at": 1, "acknowledged_at": 1, "acknowledged_by": 1}).limit(CAP))
    acts = list(db.activity_logs.find(period_q, {"patient_id": 1, "activity_type": 1, "metadata": 1}).limit(CAP))
    emotions = Counter(e["expression"] for e in db.emotion_events.find(period_q, {"expression": 1}).limit(CAP))

    acked = [a for a in alerts if a["status"] == "acknowledged"]
    mine = [a for a in acked if is_patient or a.get("acknowledged_by") == user["_id"]]
    responses = [(as_utc(a["acknowledged_at"]) - as_utc(a["created_at"])).total_seconds() for a in mine if a.get("acknowledged_at")]
    requested = db.predictions.count_documents(period_q)
    selected = db.predictions.count_documents({**period_q, "selected_sentence": {"$ne": None}})
    totals = Counter(a["activity_type"] for a in acts)
    last = db.activity_logs.find_one(scope_q, sort=[("created_at", -1)])
    recent = [{"activity_type": a["activity_type"], "description": a["description"], "created_at": a["created_at"]}
              for a in db.activity_logs.find(scope_q).sort("created_at", -1).limit(8)]

    out = {
        "scope": user["role"], "days": days, "period_start": iso(start), "period_end": iso(now), "tz_offset": tz_offset,
        "member_since": iso(user["created_at"]), "last_activity_at": iso(last["created_at"]) if last else None,
        "patients_count": len(ids),
        "messages": {"total": len(msgs), "by_source": dict(Counter(m["source"] for m in msgs)), "by_language": dict(Counter(m["language"] for m in msgs)),
                     "avg_words": round(sum(len(m["message_text"].split()) for m in msgs) / len(msgs), 1) if msgs else 0.0},
        "alerts": {"total": len(alerts), "acknowledged": len(acked), "open": sum(1 for a in alerts if a["status"] in ("pending", "sent")),
                   "failed": sum(1 for a in alerts if a["status"] == "failed"), "avg_response_seconds": _avg(responses)},
        "predictions": {"requested": requested, "selected": selected, "acceptance_rate": round(selected / requested, 3) if requested else None},
        "phrase_uses": totals.get("phrase_selected", 0), "emotion_events": dict(emotions), "activity_totals": dict(totals),
        "recent_activity": serialize(recent),
    }

    if is_patient:
        patient = own_patient(db, user)
        counts = Counter(a.get("metadata", {}).get("phrase_id") for a in acts if a["activity_type"] == "phrase_selected")
        counts.pop(None, None)
        oids = []
        for pid_str in counts:
            try:
                oids.append(ObjectId(pid_str))
            except Exception:  # noqa: BLE001
                continue
        docs = {str(p["_id"]): p for p in db.phrases.find({"_id": {"$in": oids}})}
        out["top_phrases"] = [{"id": k, "text_en": docs[k].get("text_en"), "text_ur": docs[k].get("text_ur"), "category": docs[k]["category"], "uses": n}
                              for k, n in counts.most_common(5) if k in docs]
        cal = db.calibration_profiles.find_one({"patient_id": patient["_id"]}, sort=[("updated_at", -1)])
        out["calibration"] = {"count": db.calibration_profiles.count_documents({"patient_id": patient["_id"]}),
                              "last_calibrated_at": iso(cal["updated_at"]) if cal else None,
                              "sensitivity": cal["sensitivity"] if cal else None, "dwell_time": cal["dwell_time"] if cal else None}
        out["caregivers_connected"] = len(patient.get("caregiver_ids", []))
    else:
        names = patient_names(db, ids)
        m_by, a_by, k_by = Counter(m["patient_id"] for m in msgs), Counter(a["patient_id"] for a in alerts), Counter(a["patient_id"] for a in acked)
        rows = []
        for pid in ids:
            la = db.activity_logs.find_one({"patient_id": pid}, sort=[("created_at", -1)])
            rows.append({"patient_id": str(pid), "full_name": names.get(pid, ""), "messages": m_by[pid], "alerts": a_by[pid],
                         "acknowledged": k_by[pid], "last_activity_at": iso(la["created_at"]) if la else None})
        out["patients"] = rows
        out["alerts_acknowledged_by_you"] = len(mine)
    return out


def timeline(db, user, patient_id, days: int, tz_offset: int) -> dict:
    ids = patient_scope(db, user, patient_id)
    start, _, first, last = _window(days, tz_offset)
    off = timedelta(minutes=tz_offset)
    buckets = {first + timedelta(days=i): Counter() for i in range((last - first).days + 1)}
    for a in db.activity_logs.find({"patient_id": {"$in": ids}, "created_at": {"$gte": start}}, {"activity_type": 1, "created_at": 1}).limit(CAP):
        day = (as_utc(a["created_at"]) + off).date()
        if day in buckets:
            buckets[day][a["activity_type"]] += 1
            buckets[day]["_total"] += 1
    series = [{"date": d.isoformat(), "messages": c["message_sent"], "phrases": c["phrase_selected"], "alerts": c["emergency_alert_created"], "total": c["_total"]}
              for d, c in buckets.items()]
    return {"days": days, "tz_offset": tz_offset, "series": series}
