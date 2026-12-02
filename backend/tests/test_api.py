from __future__ import annotations

import unittest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.services.gemini_service import (
    ProviderExecutionError,
    ProviderQuotaError,
    ProviderTimeoutError,
)


class StubSuccessProvider:
    async def generate(self, text: str, timeout_seconds: float) -> str:
        return "Hola, ¿cómo estás?"


class StubTimeoutProvider:
    async def generate(self, text: str, timeout_seconds: float) -> str:
        raise ProviderTimeoutError("timeout")


class StubQuotaProvider:
    async def generate(self, text: str, timeout_seconds: float) -> str:
        raise ProviderQuotaError("quota")


class StubErrorProvider:
    async def generate(self, text: str, timeout_seconds: float) -> str:
        raise ProviderExecutionError("provider failure")


class StubInvalidProvider:
    async def generate(self, text: str, timeout_seconds: float) -> str:
        return "   "


class ExpresaBackendTestCase(unittest.TestCase):
    def _make_settings(self, **overrides) -> Settings:
        base = {
            "gemini_api_key": "",
            "gemini_model": "",
            "allowed_origins": ["http://localhost:4200"],
            "environment": "test",
            "request_timeout_seconds": 5.0,
            "rate_limit_requests": 5,
            "rate_limit_window_seconds": 60,
            "daily_quota_limit": 20,
        }
        base.update(overrides)
        return Settings(**base)

    def test_rejects_additional_fields(self) -> None:
        client = TestClient(create_app(self._make_settings()))
        self.assertEqual(client.post("/api/v1/assistant/refine", json={"text":"hola","landmarks":[]}).status_code, 422)

    def test_provider_cannot_add_words(self) -> None:
        client = TestClient(create_app(self._make_settings(), provider=StubSuccessProvider()))
        self.assertEqual(client.post("/api/v1/assistant/refine", json={"text":"hasta mañana"}).json()["suggestedText"],"hasta mañana")

    def test_settings_from_environment(self) -> None:
        from unittest.mock import patch
        from app.core.config import load_settings
        with patch.dict("os.environ", {"ALLOWED_ORIGINS":"https://uno.example, https://dos.example", "GEMINI_API_KEY":"", "ENVIRONMENT":"staging"}):
            cfg = load_settings()
            self.assertEqual(cfg.allowed_origins, ["https://uno.example", "https://dos.example"])
            self.assertFalse(cfg.is_gemini_configured)
            self.assertEqual(cfg.environment, "staging")

    def test_health_check(self) -> None:
        client = TestClient(create_app(self._make_settings()))
        resp = client.get("/health")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["status"], "ok")

    def test_capabilities_when_gemini_unconfigured(self) -> None:
        client = TestClient(create_app(self._make_settings()))
        resp = client.get("/api/v1/capabilities")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertFalse(body["geminiAvailable"])
        self.assertEqual(body["status"], "degraded")

    def test_refine_when_gemini_unconfigured_returns_original(self) -> None:
        client = TestClient(create_app(self._make_settings()))
        resp = client.post("/api/v1/assistant/refine", json={"text": "hola como estas"})
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["originalText"], "hola como estas")
        self.assertEqual(body["suggestedText"], "hola como estas")
        self.assertFalse(body["providerAvailable"])

    def test_refine_preserves_isolated_letters_unchanged(self) -> None:
        client = TestClient(create_app(self._make_settings(), provider=StubSuccessProvider()))
        resp = client.post("/api/v1/assistant/refine", json={"text": "A B C"})
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["suggestedText"], "A B C")
        self.assertFalse(body["changed"])

    def test_refine_success_with_provider(self) -> None:
        client = TestClient(create_app(self._make_settings(), provider=StubSuccessProvider()))
        resp = client.post("/api/v1/assistant/refine", json={"text": "hola como estas"})
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["suggestedText"], "Hola, ¿cómo estás?")
        self.assertTrue(body["changed"])
        self.assertTrue(body["providerAvailable"])

    def test_validation_rejects_empty_and_overlong_input(self) -> None:
        client = TestClient(create_app(self._make_settings()))
        r_empty = client.post("/api/v1/assistant/refine", json={"text": "   "})
        self.assertEqual(r_empty.status_code, 422)

        r_long = client.post("/api/v1/assistant/refine", json={"text": "a" * 501})
        self.assertEqual(r_long.status_code, 422)

    def test_provider_timeout_returns_504(self) -> None:
        client = TestClient(create_app(self._make_settings(), provider=StubTimeoutProvider()))
        resp = client.post("/api/v1/assistant/refine", json={"text": "hola mundo"})
        self.assertEqual(resp.status_code, 504)

    def test_provider_quota_returns_429(self) -> None:
        client = TestClient(create_app(self._make_settings(), provider=StubQuotaProvider()))
        resp = client.post("/api/v1/assistant/refine", json={"text": "hola mundo"})
        self.assertEqual(resp.status_code, 429)

    def test_provider_error_returns_502(self) -> None:
        client = TestClient(create_app(self._make_settings(), provider=StubErrorProvider()))
        resp = client.post("/api/v1/assistant/refine", json={"text": "hola mundo"})
        self.assertEqual(resp.status_code, 502)

    def test_provider_invalid_response_returns_502(self) -> None:
        client = TestClient(create_app(self._make_settings(), provider=StubInvalidProvider()))
        resp = client.post("/api/v1/assistant/refine", json={"text": "hola mundo"})
        self.assertEqual(resp.status_code, 502)

    def test_rate_limiting_enforced(self) -> None:
        client = TestClient(
            create_app(self._make_settings(rate_limit_requests=2), provider=StubSuccessProvider())
        )
        self.assertEqual(client.post("/api/v1/assistant/refine", json={"text": "hola mundo"}).status_code, 200)
        self.assertEqual(client.post("/api/v1/assistant/refine", json={"text": "hola mundo"}).status_code, 200)
        self.assertEqual(client.post("/api/v1/assistant/refine", json={"text": "hola mundo"}).status_code, 429)

    def test_cors_restricted_to_allowed_origins(self) -> None:
        client = TestClient(create_app(self._make_settings(allowed_origins=["https://expresa.vercel.app"])))
        ok = client.options(
            "/api/v1/assistant/refine",
            headers={
                "Origin": "https://expresa.vercel.app",
                "Access-Control-Request-Method": "POST",
            },
        )
        self.assertEqual(ok.headers.get("access-control-allow-origin"), "https://expresa.vercel.app")

        blocked = client.options(
            "/api/v1/assistant/refine",
            headers={
                "Origin": "https://malicious.example",
                "Access-Control-Request-Method": "POST",
            },
        )
        self.assertIsNone(blocked.headers.get("access-control-allow-origin"))


if __name__ == "__main__":
    unittest.main()
