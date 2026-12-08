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


if __name__ == "__main__":
    unittest.main()
