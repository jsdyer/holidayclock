"""Fetch and check the three GOV.UK bank holiday divisions before publication."""
from collections import Counter
from datetime import date, datetime, timezone
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen


URL = "https://www.gov.uk/bank-holidays.json"
OUTPUT = Path(__file__).resolve().parents[1] / "web/data/uk.json"
MINIMUM = {"england-and-wales": 8, "scotland": 9, "northern-ireland": 10}
ATTRIBUTION = "Contains public sector information licensed under the Open Government Licence v3.0."
LICENCE = "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"


def capture(payload, now):
    divisions = {}
    coverage = None
    for key, minimum in MINIMUM.items():
        division = payload.get(key, {})
        if division.get("division") != key or not isinstance(division.get("events"), list):
            raise ValueError(f"Missing {key} events")
        events, seen, counts = [], set(), Counter()
        for entry in division["events"]:
            day = date.fromisoformat(entry["date"])
            title, note = entry["title"], entry["notes"]
            if not isinstance(title, str) or not title.strip() or not isinstance(note, str):
                raise ValueError(f"Invalid holiday in {key}")
            if day in seen or day.isoformat() != entry["date"]:
                raise ValueError(f"Invalid or duplicate date in {key}")
            seen.add(day)
            counts[day.year] += 1
            events.append({"date": day.isoformat(), "title": title, "notes": note})
        if not {now.year, now.year + 1}.issubset(counts):
            raise ValueError(f"No current and next year for {key}")
        years = list(range(min(counts), max(counts) + 1))
        if coverage is not None and years != coverage:
            raise ValueError("Divisions differ in coverage")
        for year in years:
            if counts[year] < minimum or not all(any(d.year == year and d.month == m for d in seen)
                                                for m in (1, 12)):
                raise ValueError(f"Incomplete {key} year {year}")
        coverage = years
        divisions[key] = sorted(events, key=lambda event: event["date"])
    return {"schema": "coolcode.holidays.uk.v1", "source": URL,
            "attribution": ATTRIBUTION, "licence": LICENCE,
            "retrievedAt": now.isoformat(timespec="seconds").replace("+00:00", "Z"),
            "years": coverage, "divisions": divisions}


def refresh():
    with urlopen(URL, timeout=30) as response:
        if response.status != 200:
            raise ValueError(f"Unexpected HTTP {response.status}")
        data = capture(json.loads(response.read(1_000_000)), datetime.now(timezone.utc))
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=OUTPUT.parent, delete=False) as tmp:
        json.dump(data, tmp, ensure_ascii=False, indent=2)
        tmp.write("\n")
    Path(tmp.name).replace(OUTPUT)
    print("Saved GOV.UK bank holidays for", data["years"])


if __name__ == "__main__":
    refresh()
