import unittest
from types import SimpleNamespace

import numpy as np
import torch

from app.routers.classification import _public_result
from app.services.waste_classifier import (
    MODEL_ID,
    WASTE_CATEGORIES,
    WASTE_QUERIES,
    WasteClassifier,
    classification_properties,
)


class FakeProcessor:
    def __init__(self, scores, labels, boxes):
        self.result = {
            "scores": torch.tensor(scores),
            "labels": torch.tensor(labels),
            "boxes": torch.tensor(boxes, dtype=torch.float32),
        }

    def __call__(self, **kwargs):
        return {}

    def post_process_object_detection(self, **kwargs):
        return [self.result]


class WasteClassificationTests(unittest.TestCase):
    def test_detector_has_the_four_requested_categories(self):
        self.assertEqual(
            WASTE_CATEGORIES,
            ("Wet/Organic", "Dry/Recyclable", "E-Waste", "Hazardous/Sanitary"),
        )
        self.assertTrue(WASTE_QUERIES)
        self.assertTrue(
            all(query.category in WASTE_CATEGORIES for query in WASTE_QUERIES)
        )

    def test_saved_legacy_category_still_round_trips(self):
        self.assertEqual(
            classification_properties("Recyclable / Degradable"),
            {
                "recyclability": "Recyclable",
                "biodegradability": "Degradable",
            },
        )
        self.assertEqual(
            classification_properties("Organic Waste"),
            {
                "recyclability": "Non-Recyclable",
                "biodegradability": "Degradable",
            },
        )
        self.assertIsNone(classification_properties("Unknown"))

    def test_predict_returns_multiple_deduplicated_items_and_categories(self):
        battery = next(i for i, query in enumerate(WASTE_QUERIES) if query.item_name == "battery")
        phone = next(i for i, query in enumerate(WASTE_QUERIES) if query.item_name == "smartphone")
        peel = next(i for i, query in enumerate(WASTE_QUERIES) if query.item_name == "banana peel")
        bottle = next(i for i, query in enumerate(WASTE_QUERIES) if query.item_name == "clean plastic bottle")
        classifier = WasteClassifier()
        classifier.model = lambda **kwargs: SimpleNamespace()
        classifier.processor = FakeProcessor(
            [0.82, 0.74, 0.61, 0.18],
            [battery, phone, peel, bottle],
            [
                [0, 0, 20, 20],
                [1, 1, 19, 19],
                [30, 30, 50, 50],
                [60, 60, 80, 80],
            ],
        )

        result = classifier.predict(np.zeros((100, 100, 3), dtype=np.uint8))

        self.assertEqual(result["model"], MODEL_ID)
        self.assertEqual(result["total_items_detected"], 3)
        self.assertEqual(
            result["categories_present"],
            ["E-Waste", "Wet/Organic", "Dry/Recyclable"],
        )
        self.assertEqual(
            [detection["item_name"] for detection in result["detections"]],
            ["battery", "banana peel", "clean plastic bottle"],
        )
        self.assertEqual(result["detections"][0]["confidence"], "High")
        self.assertEqual(result["detections"][2]["confidence"], "Low")

    def test_public_payload_matches_detection_schema(self):
        payload = _public_result(
            {
                "total_items_detected": 1,
                "categories_present": ["Wet/Organic"],
                "detections": [
                    {
                        "item_name": "banana peel",
                        "category": "Wet/Organic",
                        "confidence": "High",
                        "disposal_note": "Put it in the wet/organic bin or compost it.",
                        "_score": 0.8,
                        "_box": np.array([0, 0, 10, 10]),
                    }
                ],
            }
        )

        self.assertEqual(set(payload), {"total_items_detected", "categories_present", "detections"})
        self.assertEqual(
            set(payload["detections"][0]),
            {"item_name", "category", "confidence", "disposal_note"},
        )

    def test_no_detections_returns_an_empty_result(self):
        classifier = WasteClassifier()
        classifier.model = lambda **kwargs: SimpleNamespace()
        classifier.processor = FakeProcessor([], [], [])

        result = classifier.predict(np.zeros((32, 32, 3), dtype=np.uint8))

        self.assertEqual(result["total_items_detected"], 0)
        self.assertEqual(result["categories_present"], [])
        self.assertEqual(result["detections"], [])


if __name__ == "__main__":
    unittest.main()
