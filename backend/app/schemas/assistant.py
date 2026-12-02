from __future__ import annotations

from pydantic import BaseModel, Field

from pydantic import ConfigDict


class RefineRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    text: str = Field(min_length=1, max_length=500, description="Texto confirmado para revisar.")


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "expresa-api"
    environment: str


class CapabilitiesResponse(BaseModel):
    status: str
    geminiAvailable: bool
    modelConfigured: bool
    maxTextLength: int
    message: str


class RefineResponse(BaseModel):
    originalText: str
    suggestedText: str
    changed: bool
    note: str
    providerAvailable: bool
