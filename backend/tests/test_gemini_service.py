import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

from services import gemini_service as ai


class GeminiServiceTests(unittest.TestCase):
    def test_metrics_with_zero_denominators_return_none_rates(self):
        metrics = ai.compute_metrics([{"clicks": 0, "impressions": 0, "reach": 0, "expenses": 0}])

        self.assertIsNone(metrics["ctr_percent"])
        self.assertIsNone(metrics["engagement_rate_percent"])
        self.assertIsNone(metrics["conversion_rate_percent"])
        self.assertIsNone(metrics["cost_per_click"])
        self.assertIsNone(metrics["cost_per_conversion"])
        self.assertIsNone(metrics["roi_percent"])

    def test_ai_generation_retries_are_bounded(self):
        generate = Mock(return_value=SimpleNamespace(text="not valid json"))
        client = SimpleNamespace(models=SimpleNamespace(generate_content=generate))

        with patch.object(ai, "_get_client", return_value=client), self.assertRaises(ai.AIServiceError):
            ai._generate_json("prompt", lambda _value: {})

        self.assertEqual(generate.call_count, 3)


if __name__ == "__main__":
    unittest.main()
