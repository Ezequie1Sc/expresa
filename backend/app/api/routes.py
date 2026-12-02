from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request, status

from app.schemas.assistant import (
    CapabilitiesResponse,
    HealthResponse,
    RefineRequest,
    RefineResponse,
)
from app.services.gemini_service import (
    ProviderExecutionError,
    ProviderInvalidResponseError,
    ProviderQuotaError,
    ProviderTimeoutError,
)

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["Sistema"])
async def health_check(request: Request) -> HealthResponse:
    settings = request.app.state.settings
    return HealthResponse(status="ok", service="expresa-api", environment=settings.environment)


@router.get("/api/v1/capabilities", response_model=CapabilitiesResponse, tags=["Capacidades"])
async def get_capabilities(request: Request) -> CapabilitiesResponse:
    settings = request.app.state.settings
    service = request.app.state.assistant_service
    available = service.is_available
    return CapabilitiesResponse(
        status="ok" if available else "degraded",
        geminiAvailable=available,
        modelConfigured=bool(settings.gemini_model),
        maxTextLength=settings.max_text_length,
        message=(
            "Asistencia lingüística opcional disponible."
            if available
            else "Gemini no está configurado. Las funciones locales de Expresa continúan operativas."
        ),
    )


@router.post("/api/v1/assistant/refine", response_model=RefineResponse, tags=["Asistencia"])
async def refine_text(payload: RefineRequest, request: Request) -> RefineResponse:
    limiter = request.app.state.limiter
    service = request.app.state.assistant_service

    client_ip = request.client.host if request.client else "unknown"
    allowed, reason = limiter.check_and_consume(client_ip)
    if not allowed:
        detail = (
            "Se alcanzó la cuota diaria de asistencia opcional."
            if reason == "quota_exceeded"
            else "Demasiadas solicitudes consecutivas. Intenta nuevamente en unos segundos."
        )
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=detail)

    try:
        return await service.refine(payload.text)
    except ProviderTimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Tiempo de espera agotado al consultar el proveedor de IA.",
        ) from exc
    except ProviderQuotaError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Cuota del proveedor Gemini agotada temporalmente.",
        ) from exc
    except ProviderInvalidResponseError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Respuesta inválida del proveedor de asistencia lingüística.",
        ) from exc
    except ProviderExecutionError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="No se pudo completar la sugerencia lingüística en este momento.",
        ) from exc
