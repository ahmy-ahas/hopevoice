import asyncio
import logging

import anyio.from_thread

log = logging.getLogger("hopevoice.ws")


class ConnectionManager:
    """In-memory registry of live sockets keyed 'patient:<id>' / 'caregiver:<id>'.
    Several sockets per user are supported. State is per process (use one worker, or add a broker, to scale out)."""

    def __init__(self):
        self._conns: dict[str, set] = {}

    def connect(self, key, ws) -> bool:
        first = key not in self._conns or not self._conns[key]
        self._conns.setdefault(key, set()).add(ws)
        return first

    def disconnect(self, key, ws) -> bool:
        s = self._conns.get(key)
        if not s:
            return False
        s.discard(ws)
        if not s:
            del self._conns[key]
            return True
        return False

    def is_online(self, key) -> bool:
        return bool(self._conns.get(key))

    async def send(self, key, event) -> tuple[int, int]:
        """Returns (attempted, delivered). Dead sockets are dropped."""
        attempted = delivered = 0
        for ws in list(self._conns.get(key, ())):
            attempted += 1
            try:
                await asyncio.wait_for(ws.send_json(event), timeout=5)
                delivered += 1
            except Exception as e:  # noqa: BLE001
                log.warning("Dropping dead websocket for %s: %s", key, e)
                self.disconnect(key, ws)
        return attempted, delivered

    async def send_many(self, keys, event) -> tuple[int, int]:
        a = d = 0
        for k in keys:
            x, y = await self.send(k, event)
            a, d = a + x, d + y
        return a, d

    def send_many_sync(self, keys, event) -> tuple[int, int]:
        """For sync endpoints (they run in worker threads). A delivery-mechanism failure is reported as attempted-but-undelivered."""
        keys = list(keys)
        if not keys:
            return 0, 0
        try:
            return anyio.from_thread.run(self.send_many, keys, event)
        except Exception:  # noqa: BLE001
            log.exception("WebSocket delivery failed")
            return len(keys), 0


manager = ConnectionManager()
pk = lambda pid: f"patient:{pid}"      # noqa: E731
ck = lambda cid: f"caregiver:{cid}"    # noqa: E731
