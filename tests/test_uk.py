"""Validate GOV.UK data integrity offline using the retained capture."""
from datetime import datetime
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import refresh_uk as uk


class UKTests(unittest.TestCase):
    def setUp(self):
        self.saved = json.loads(uk.OUTPUT.read_text())
        self.now = datetime.fromisoformat(self.saved["retrievedAt"].replace("Z", "+00:00"))
        self.payload = {key: {"division": key, "events": rows}
                        for key, rows in self.saved["divisions"].items()}

    def test_roundtrip(self):
        self.assertEqual(uk.capture(self.payload, self.now), self.saved)

    def test_missing_division(self):
        del self.payload["northern-ireland"]
        with self.assertRaises(ValueError):
            uk.capture(self.payload, self.now)

    def test_truncated_year(self):
        del self.payload["scotland"]["events"][-4:]
        with self.assertRaises(ValueError):
            uk.capture(self.payload, self.now)

    def test_duplicate(self):
        events = self.payload["england-and-wales"]["events"]
        events.append(events[0])
        with self.assertRaises(ValueError):
            uk.capture(self.payload, self.now)
