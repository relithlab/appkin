import unittest
from unittest.mock import Mock, patch

from app_market.reference import lookup, search


class ReferenceSearchTests(unittest.TestCase):
    def setUp(self):
        self.provider = Mock()

    def test_spaced_brand_is_prioritized_and_related_matches_remain(self):
        self.provider.search.return_value = [
            {"appId": "app.other", "title": "Calorie Diary", "developer": "Other"},
            {"appId": "app.brand", "title": "MyFitnessPal: Calorie Counter", "developer": "Brand"},
        ]
        self.assertEqual([row["appId"] for row in lookup(self.provider, "My Fitness Pal")], ["app.brand", "app.other"])

    def test_store_matches_with_localized_titles_are_not_dropped(self):
        self.provider.search.return_value = [{"appId": "app.money", "title": "财富管家", "developer": "Money"}]
        self.assertEqual(lookup(self.provider, "wealth tracker")[0]["appId"], "app.money")

    def test_named_app_is_promoted_before_the_result_limit(self):
        self.provider.search.return_value = [
            {"appId": f"app.other_{i}", "title": f"Similar App {i}", "developer": "Other"} for i in range(10)
        ] + [{"appId": "app.brand", "title": "MyFitnessPal: Calorie Counter", "developer": "Brand"}]
        rows = search(self.provider, "My Fitness Pal")
        self.assertEqual(rows[0]["appId"], "app.brand")
        self.assertEqual(len(rows), 8)

    def test_featured_card_is_confirmed_and_deduplicated(self):
        self.provider.search.return_value = [
            {"appId": None, "title": "Bakesy", "developer": "Bakesy"},
            {"appId": "app.bakesy.release", "title": "Bakesy", "developer": "Bakesy"},
            {"appId": "bad/id", "title": "Invalid"},
        ]
        self.provider.listing.return_value = {"appId": "app.bakesy.release", "title": "Bakesy", "developer": "Bakesy", "icon": "https://example.org/icon.png"}
        with patch("app_market.reference.featured_package", return_value="app.bakesy.release"):
            rows = search(self.provider, "Bakesy")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["iconUrl"], "https://example.org/icon.png")

    def test_featured_card_cannot_resolve_to_another_developer(self):
        self.provider.search.return_value = [{"appId": None, "title": "Bakesy", "developer": "Bakesy"}]
        self.provider.listing.return_value = {"appId": "app.impostor", "title": "Bakesy", "developer": "Someone else"}
        with patch("app_market.reference.featured_package", return_value="app.impostor"):
            self.assertEqual(lookup(self.provider, "Bakesy"), [])

    def test_empty_and_unavailable_results_are_not_invented(self):
        self.provider.search.return_value = []
        self.assertEqual(lookup(self.provider, "Missing app"), [])
        self.provider.search.side_effect = TimeoutError("Store unavailable")
        with self.assertRaises(TimeoutError):
            search(self.provider, "Missing app")


if __name__ == "__main__":
    unittest.main()
