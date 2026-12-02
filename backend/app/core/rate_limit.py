from __future__ import annotations

import time
from collections import defaultdict, deque


class RateAndQuotaLimiter:
    """Rate limiter por ventana deslizante por IP + cuota global diaria en memoria."""

    def __init__(self, max_requests: int, window_seconds: int, daily_quota: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.daily_quota = daily_quota
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._quota_day: int = int(time.time() // 86400)
        self._quota_used: int = 0

    def check_and_consume(self, client_key: str, now: float | None = None) -> tuple[bool, str | None]:
        ts = now if now is not None else time.time()
        current_day = int(ts // 86400)
        if current_day != self._quota_day:
            self._quota_day = current_day
            self._quota_used = 0

        if self._quota_used >= self.daily_quota:
            return False, "quota_exceeded"

        q = self._buckets[client_key]
        cutoff = ts - self.window_seconds
        while q and q[0] <= cutoff:
            q.popleft()

        if len(q) >= self.max_requests:
            return False, "rate_limited"

        q.append(ts)
        self._quota_used += 1
        return True, None

    def reset(self) -> None:
        self._buckets.clear()
        self._quota_used = 0
