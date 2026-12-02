from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from holiday_map import dates_by_year, markers, record_list, federal_names


class MapGroupingTests(unittest.TestCase):
    def test_shared_observed_date_preserves_names_nominal_dates_and_federal_flag(self):
        def row(identifier, name, named, places, federal):
            return dict(id=identifier, nameEn=name, nameFr=name, date=named, observedDate="2028-05-22",
                        federal=federal, provinces=[dict(id=p, nameEn=p) for p in places])

        data = {"years": {"2028": [row(1, "First", "2028-05-22", ["BC", "AB"], 0),
                                   row(2, "Second", "2028-05-21", ["BC"], 1)]}}
        group = dates_by_year(data)["2028"]["2028-05-22"]
        self.assertEqual(markers(group, "AB"), ["1"])
        self.assertEqual(markers(group, "BC"), ["1", "2"])
        self.assertEqual(markers(group, "PE"), [])
        self.assertEqual(federal_names(group), "Second")
        self.assertIn("Named date May 21, 2028", record_list(group))
