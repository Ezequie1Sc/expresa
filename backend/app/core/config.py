from __future__ import annotations

import os
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    gemini_api_key: str = ""
    gemini_model: str = ""
    allowed_origins: list[str] = field(default_factory=lambda: ["http://localhost:4200"])
    environment: str = "development"
    request_timeout_seconds: float = 10.0
    rate_limit_requests: int = 20
    rate_limit_window_seconds: int = 60
    daily_quota_limit: int = 500
    max_text_length: int = 500

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key.strip() and self.gemini_model.strip())


def load_settings() -> Settings:
    raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:4200")
    origins = [o.strip() for o in raw_origins.split(",") if o.strip()]
    if not origins:
        origins = ["http://localhost:4200"]

    return Settings(
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "").strip(),
        allowed_origins=origins,
        environment=os.getenv("ENVIRONMENT", "development").strip(),
        request_timeout_seconds=float(os.getenv("REQUEST_TIMEOUT_SECONDS", "10.0")),
        rate_limit_requests=int(os.getenv("RATE_LIMIT_REQUESTS", "20")),
        rate_limit_window_seconds=int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60")),
        daily_quota_limit=int(os.getenv("DAILY_QUOTA_LIMIT", "500")),
        max_text_length=500,
    )
