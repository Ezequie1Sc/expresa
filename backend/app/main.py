from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.core.config import Settings, load_settings
from app.core.rate_limit import RateAndQuotaLimiter
from app.services.gemini_service import LinguisticAssistantService, TextRefinementProvider


def create_app(
    settings: Settings | None = None,
    provider: TextRefinementProvider | None = None,
) -> FastAPI:
    cfg = settings or load_settings()

    app = FastAPI(
        title="Expresa API — Asistencia Lingüística Opcional",
        version="1.0.0",
        description=(
            "Backend ligero en FastAPI para asistencia lingüística opcional con Gemini. "
            "No recibe imágenes de cámara, video, audio ni coordenadas de manos."
        ),
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    app.state.settings = cfg
    app.state.limiter = RateAndQuotaLimiter(
        max_requests=cfg.rate_limit_requests,
        window_seconds=cfg.rate_limit_window_seconds,
        daily_quota=cfg.daily_quota_limit,
    )
    app.state.assistant_service = LinguisticAssistantService(cfg, provider=provider)
    app.include_router(router)
    return app


app = create_app()
