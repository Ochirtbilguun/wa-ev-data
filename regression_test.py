"""Check reciprocal eligibility, grounded quotes and reproducible examples."""

import unittest
from copy import deepcopy

from kindred_model import FAMILY, PEOPLE, build_demo_cases, classify, evaluate


class KindredTests(unittest.TestCase):
    def test_walkthrough(self):
        cases = build_demo_cases()["cases"]["maya"]
        self.assertEqual((cases["wants"]["match"]["name"], cases["wants"]["eligible_count"]), ("Theo", 2))
        self.assertEqual((cases["no"]["match"]["name"], cases["no"]["eligible_count"]), ("Jules", 1))
        self.assertIsNone(cases["undecided"]["match"])
        self.assertTrue(cases["undecided"]["reason"])
        self.assertIn("Theo: Theo's family-plan requirement", cases["no"]["excluded"])
        self.assertEqual(PEOPLE["maya"]["family"], "wants")

    def test_every_case_and_quote(self):
        original = deepcopy(PEOPLE)
        demo = build_demo_cases()
        self.assertEqual(len(demo["cases"]), 6)
        for key, profile in PEOPLE.items():
            self.assertEqual(set(demo["cases"][key]), set(FAMILY))
            for plan in FAMILY:
                with self.subTest(profile=key, plan=plan):
                    eligible_names = {
                        other["name"] for other_key, other in PEOPLE.items()
                        if other_key != key
                        and other["goal"] in profile["accepted_goals"]
                        and other["family"] in profile["accepted_family"]
                        and profile["goal"] in other["accepted_goals"]
                        and plan in other["accepted_family"]
                    }
                    result = demo["cases"][key][plan]
                    self.assertEqual(result, evaluate(key, plan))
                    self.assertEqual(result["eligible_count"], len(eligible_names))
                    self.assertEqual(len(result["excluded"]), len(PEOPLE) - 1 - len(eligible_names))
                    if not eligible_names:
                        self.assertIsNone(result["match"])
                        self.assertTrue(result["reason"])
                        continue
                    match = result["match"]
                    self.assertIn(match["name"], eligible_names)
                    self.assertTrue(match["question"].endswith("?"))
                    self.assertEqual(len(match["evidence"]), 2)
                    for who, quote in zip((profile, PEOPLE[match["name"].lower()]), match["evidence"]):
                        expected = {f'{who["name"]}: "{line}"' for line in who["activities"]}
                        self.assertIn(quote, expected)
        self.assertEqual(PEOPLE, original)

    def test_activity_topics(self):
        phrases = {
            "We followed a forest trail above the river.": "outdoors",
            "That jazz band played guitar at our venue.": "live music",
            "I bake bread and make fresh soup.": "cooking",
            "I draw charcoal portraits at the gallery.": "visual art",
            "Learning quantum mechanics": None,
        }
        for phrase, expected in phrases.items():
            with self.subTest(phrase=phrase):
                self.assertEqual(classify(phrase)[0], expected)


if __name__ == "__main__":
    unittest.main(verbosity=2)
