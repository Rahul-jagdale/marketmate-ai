import os
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

os.environ["SUPABASE_URL"] = "https://example.supabase.co"
os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "test-service-role-key"

import app as backend
from services.gemini_service import AIServiceError


class AIQuotaReservationTests(unittest.TestCase):
    def setUp(self):
        self.events = []
        self.user_response = SimpleNamespace(user=SimpleNamespace(id="user-id"))
        self.supabase = SimpleNamespace(
            auth=SimpleNamespace(get_user=Mock(return_value=self.user_response))
        )
        self.patches = [
            patch.object(backend, "supabase", self.supabase),
            patch.object(backend, "_limit", return_value=("free", 30)),
            patch.object(backend, "_reserve_ai_rate_limit", return_value=True),
            patch.object(
                backend,
                "_increment_usage",
                side_effect=self.reserve,
            ),
            patch.object(
                backend,
                "_release_usage",
                side_effect=lambda uid, month: self.events.append("release"),
            ),
        ]
        for active_patch in self.patches:
            active_patch.start()
            self.addCleanup(active_patch.stop)

        self.client = backend.app.test_client()

    def reserve(self, uid, limit, month):
        self.events.append("reserve")
        return self.reservation_succeeds

    def post_content(self):
        return self.client.post(
            "/api/ai/content",
            headers={"Authorization": "Bearer test-token"},
            json={
                "business": {},
                "product": {},
                "platform": "Instagram",
                "content_type": "Offers",
                "tone": "Friendly",
                "language": "English",
            },
        )

    def test_denied_reservation_never_calls_ai(self):
        self.reservation_succeeds = False
        with patch.object(backend.ai, "generate_content") as generate:
            response = self.post_content()

        self.assertEqual(response.status_code, 429)
        generate.assert_not_called()
        self.assertEqual(self.events, ["reserve"])

    def test_successful_generation_reserves_before_calling_ai(self):
        self.reservation_succeeds = True

        def generate(*args):
            self.events.append("generate")
            return {"captions": ["Example"]}

        with patch.object(backend.ai, "generate_content", side_effect=generate):
            response = self.post_content()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.events, ["reserve", "generate"])

    def test_ai_failure_releases_reservation(self):
        self.reservation_succeeds = True
        error = AIServiceError("Temporarily unavailable.", 502)

        def generate(*args):
            self.events.append("generate")
            raise error

        with patch.object(backend.ai, "generate_content", side_effect=generate):
            response = self.post_content()

        self.assertEqual(response.status_code, 502)
        self.assertEqual(self.events, ["reserve", "generate", "release"])

    def test_rate_limit_denial_stops_before_quota_or_ai(self):
        with patch.object(backend, "_reserve_ai_rate_limit", return_value=False), \
             patch.object(backend, "_increment_usage") as reserve_quota, \
             patch.object(backend.ai, "generate_content") as generate:
            response = self.post_content()

        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.json["code"], "rate_limited")
        reserve_quota.assert_not_called()
        generate.assert_not_called()

    def test_unauthenticated_request_is_rejected(self):
        with patch.object(backend.ai, "generate_content") as generate:
            response = self.client.post("/api/ai/content", json={})

        self.assertEqual(response.status_code, 401)
        generate.assert_not_called()

    def test_oversized_request_is_rejected(self):
        payload = b'{"payload":"' + b"x" * (backend.app.config["MAX_CONTENT_LENGTH"] + 1) + b'"}'
        response = self.client.post(
            "/api/ai/content",
            headers={"Authorization": "Bearer test-token", "Content-Type": "application/json"},
            data=payload,
        )

        self.assertEqual(response.status_code, 413)
        self.assertEqual(response.json["code"], "request_too_large")

    def test_invalid_input_releases_quota_without_calling_ai(self):
        self.reservation_succeeds = True
        with patch.object(backend.ai, "generate_content") as generate:
            response = self.client.post(
                "/api/ai/content",
                headers={"Authorization": "Bearer test-token"},
                json={"business": {}, "product": {}, "platform": "unknown"},
            )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json["code"], "invalid_input")
        generate.assert_not_called()
        self.assertEqual(self.events, ["reserve", "release"])

    def test_invalid_collection_shapes_return_client_error(self):
        self.reservation_succeeds = True
        with patch.object(backend.ai, "generate_improvements") as generate:
            response = self.client.post(
                "/api/ai/improvements",
                headers={"Authorization": "Bearer test-token"},
                json={"business": {}, "analysis": []},
            )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json["code"], "invalid_input")
        generate.assert_not_called()
        self.assertEqual(self.events, ["reserve", "release"])


if __name__ == "__main__":
    unittest.main()
